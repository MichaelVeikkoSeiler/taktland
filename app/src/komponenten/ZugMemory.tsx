/**
 * «Zug-Memory» für Kinder von 4 bis 8 Jahren (Michael, 2026-12-04: «Für Familien, die im Zug umherreisen … etwas für Kinder zwischen 4 und 8 Jahren»,
 * dann «Zug Memory»): Kartenpaare mit den Loks und Wagen aus Michaels Seitenansichten (assets/gleisbau/zug/seite_*.webp). Ohne Lesen spielbar, kein
 * Verlieren, keine Zeit, keine Punkte; ein falsches Paar dreht sich einfach wieder um. Funktioniert ohne Empfang, keine Links hinaus. Alles gewählt.
 */
import { Zeichen } from './Zeichen'
import { useEffect, useId, useRef, useState } from 'react'
import { antwortTon } from '../audio'
import { konfettiWerfen } from './Bilderpuzzle'
import { Zurueck } from './Zurueck'
import { BILDER } from '../bilderpuzzle'
import { partieMerken } from '../spielverlauf'
import { SpielVerlauf } from './SpielVerlauf'

import MASSE_SEITE from '../assets/gleisbau/zug/masse_seite.json'
import { SpielTitel } from './SpielTitel'
import MASSE_OBEN from '../assets/gleisbau/zug/masse.json'
const SEITE = import.meta.glob<string>('../assets/gleisbau/zug/seite_*.webp', { eager: true, import: 'default' })
const OBEN = import.meta.glob<string>('../assets/gleisbau/zug/{lok,wagen}_*.webp', { eager: true, import: 'default' })
/** ein Motiv: das Bild, das Wort fürs Vorlesen und ob es die Karte füllt (Stimmungsbild) oder auf einem Gleis steht (Fahrzeug) */
interface Motiv { url: string; wort: string; voll: boolean; seite?: boolean; /** Länge und Höhe des Fahrzeugs auf der Karte, in Einheiten von 400 × 300 */ l?: number; h?: number }
/**
 * gleiche Länge von der Seite und von oben (seit 2026-12-06, Michael: «Warum stimmen die Seiten und Bilder von oben der Loks von der Länge her nicht überein?»):
 * vorher füllte jedes Bild von oben die Breite und jedes von der Seite die Höhe, die Dampflok war von der Seite nur gut halb so lang; jetzt ist die Länge eines
 * Fahrzeugs in beiden Ansichten die Breite seines Seitenbilds im selben Massstab (der längste Wagen 340 von 400), die Höhe nach dem Bild
 */
const MASS_SEITE = 340 / Math.max(...Object.values(MASSE_SEITE).map((m) => m.w))
function groesse(name: string, seite: boolean): { l: number; h: number } {
  const grund = name.replace(/_\d$/, ''), ms = (MASSE_SEITE as Record<string, { w: number; h: number }>)[grund]
  const m = seite ? ms : (MASSE_OBEN as Record<string, { w: number; h: number }>)[name] ?? (MASSE_OBEN as Record<string, { w: number; h: number }>)[grund]
  const l = ms ? ms.w * MASS_SEITE : 300
  return { l, h: m ? (l * m.h) / m.w : 100 }
}
/** die Höhe des Fahrdrahts über der Libelle, für die Wagen */
const DRAHT_LIBELLE = 196 - groesse('lok_libelle', true).h + 3
const WORT: Record<string, string> = {
  lok_adler: 'Schnellzuglok', lok_libelle: 'rote Lok', lok_steinbock: 'grüne Lok', lok_baer: 'braune Diesellok', lok_murmeli: 'gelbe Rangierlok',
  wagen_person: 'Personenwagen', wagen_steuer: 'Steuerwagen', wagen_rungen: 'Holzwagen', wagen_schuett: 'Kieswagen', wagen_kessel: 'schwarzer Tankwagen',
  wagen_milch: 'Milchwagen', wagen_container: 'Containerwagen', wagen_auto: 'Autowagen', wagen_gedeckt: 'Güterwagen',
  lok_blitz: 'moderner Triebzug', wagen_blitz: 'moderner Personenwagen', wagen_blitz_steuer: 'moderner Steuerwagen', lok_dampf: 'Dampflok', lok_tender: 'Kohlentender',
}
const wortVon = (name: string) => {
  const grund = name.replace(/_(leer|beladen)(_\d)?$/, '')
  return `${WORT[grund] ?? 'Wagen'}${name.includes('_leer') ? ', leer' : ''}`
}
/**
 * Rollmaterial: alle Loks und Wagen von der Seite und von oben (seit 2026-12-04 beide, sonst reichten sie nicht für 32 Paare; Michael: «es soll aber noch die
 * Möglichkeit von 24 und 32 Paare geben»)
 */
// ohne den Tender: er gehört zur Dampflok und ist kein eigenes Fahrzeug mehr (seit 2026-12-06, Michael: «Bitte entferne aus der Memory den Tender»)
const ROLLMATERIAL: Motiv[] = [
  ...Object.entries(SEITE).filter(([p]) => !p.includes('tender')).map(([p, url]) => { const n = p.replace(/^.*seite_/, '').replace('.webp', ''); return { url, wort: `${wortVon(n)} von der Seite`, voll: false, seite: true, ...groesse(n, true) } }),
  ...Object.entries(OBEN).filter(([p]) => !p.includes('tender')).map(([p, url]) => { const n = p.replace(/^.*\//, '').replace('.webp', ''); return { url, wort: `${wortVon(n)} von oben`, voll: false, ...groesse(n, false) } }),
]
/** Stimmungsbilder: Michaels Illustrationen wie im Bilderpuzzle (Auftaktbilder hell und dunkel, Bilder nur fürs Puzzle) */
const STIMMUNG: Motiv[] = BILDER.map((b) => ({ url: b.url, wort: b.titel, voll: true }))
const SAMMLUNGEN = { roll: ROLLMATERIAL, stimmung: STIMMUNG }
type Sammlung = keyof typeof SAMMLUNGEN

/** fünf Grössen, als Zahl der Paare (gewählt): klein für die Jüngsten, 24 und 32 seit 2026-12-04 */
// seit 2026-12-05 auch 16 Paare (Michael: «Ein 32er auch anbieten»)
const GROESSEN = [3, 6, 8, 16, 24, 32]
/** so lange bleibt ein falsches Paar offen (gewählt) */
const FALSCH_MS = 1100
/** leichter Schatten, damit die Karten wie echte Karten auf dem Tisch liegen; ohne grünen Rand für gefundene Paare (Michael, 2026-12-05: «Die grünen Ränder bitte weg. Die Karten leicht schattieren damit sie leicht real wirken»; gewählt) */
// seit 2026-12-05 scharf statt weich (Michael: «Die Schatten ziemlich scharf machen»): hart nach unten rechts, Licht von oben links wie auf dem Brett
const KARTE_SCHATTEN = '2px 3px 0 rgba(0,0,0,.28)'
/**
 * die Karten so gross wie möglich (Michael, 2026-12-04: «Allgemein bei Memory die Karten so groß wie möglich abbilden»): die Zahl der Spalten, bei der die
 * Karten am grössten sind und alle zugleich auf den Bildschirm passen; passt keine, auf dem Handy 4 Spalten (mehr Zeilen, man rollt), breiter 8
 */
function spaltenWaehlen(n: number, breite: number, hoehe: number, abstand: number) {
  let beste = 0, besteW = 0
  // bis 16 Spalten, damit auch quer auf dem Handy alle Karten ins Bild passen (Michael, 2026-12-04: «Je nachdem, ob das Mobile quer- oder hochformatig gehalten wird»)
  for (let c = 2; c <= Math.min(n, 16); c++) {
    const r = Math.ceil(n / c), w = (breite - abstand * (c - 1)) / c
    if (r * w * 0.75 + abstand * (r - 1) <= hoehe && w > besteW) { beste = c; besteW = w }
  }
  return beste || (breite < 640 ? 4 : 8)
}
/**
 * Punkte für die Historie (Michael, 2026-12-04: «es soll auch eine Historie geben, so wie bei den anderen Spielen»): je Paar ein Zug ist das Beste; 100 Punkte,
 * wenn jedes Paar beim ersten Versuch passt, sonst Paare durch Züge mal 100 (gewählt)
 */
const punkteVon = (paare: number, zuege: number) => Math.round((100 * paare) / Math.max(paare, zuege))

/**
 * ein Stück Gleisbau als Grund der Fahrzeugkarten (Michael, 2026-12-04: «die Wagen sind immer unten, kannst du diese in die Mitte setzen und sie auf einen
 * zufälligen Teil aus Gleisbau setzen?»): ein Boden aus dem Gleisbau, quer ein gerades Gleis wie dort, dazu zwei Bäume, Büsche oder Häuser am Rand; je Paar
 * gleich, damit die beiden Karten gleich aussehen. Auswahl gewählt.
 */
const GB = import.meta.glob<string>('../assets/gleisbau/gb_{grund,textur,obj}_*.webp', { eager: true, import: 'default' })
const gb = (n: string) => GB[`../assets/gleisbau/${n}.webp`]
/** Böden mit Gewicht: Acker seltener (Michael, 2026-12-04: «bitte etwas weniger Acker, dafür auch mal Weichen oder Kurven oder so einbauen») */
const BOEDEN: Array<{ grund: string; deko: string[]; gewicht: number }> = [
  { grund: 'gb_grund_wiese_01', gewicht: 4, deko: ['gb_obj_laubbaum_01', 'gb_obj_laubbaum_02', 'gb_obj_busch_01', 'gb_obj_busch_02', 'gb_obj_haus_01', 'gb_obj_haus_03', 'gb_obj_nadelbaum_01', 'gb_obj_fels_01'] },
  { grund: 'gb_grund_winter_01', gewicht: 2, deko: ['gb_obj_nadelbaum_schnee_01', 'gb_obj_nadelbaum_schnee_02', 'gb_obj_schneemann_01', 'gb_obj_haus_winter_01', 'gb_obj_busch_winter_01'] },
  { grund: 'gb_textur_acker_01', gewicht: 1, deko: ['gb_obj_scheune_01', 'gb_obj_bauernhof_01', 'gb_obj_laubbaum_03', 'gb_obj_busch_01'] },
  { grund: 'gb_textur_waldboden_01', gewicht: 2, deko: ['gb_obj_nadelbaum_02', 'gb_obj_nadelbaum_03', 'gb_obj_nadelbaum_04', 'gb_obj_laubbaum_04', 'gb_obj_fels_02'] },
  { grund: 'gb_grund_stadt_01', gewicht: 2, deko: ['gb_obj_stadt_altstadt_01', 'gb_obj_stadt_block_01', 'gb_obj_laubbaum_02'] },
].filter((b) => gb(b.grund))
/**
 * Gleisbilder für die Ansicht von oben: das Fahrzeug immer auf dem geraden Gleis in der Mitte, dazu eine Weiche nach oben oder unten, ein zweites Gleis oder
 * eine Kurve in der Ecke; je Bild die freien Plätze für den Schmuck (x von, x bis, y). Formen und Gewichte gewählt. Weichen und Kurven seit 2026-12-04 wieder
 * weg (Michael: «weichen und kurven entfernen»), nur das gerade Gleis bleibt.
 */
const GLEISBILDER: Array<{ gewicht: number; extra: string[]; platz: Array<[number, number, number]> }> = [
  { gewicht: 2, extra: [], platz: [[40, 160, 48], [240, 360, 252]] },
]
const gewichtet = <T extends { gewicht: number },>(l: T[]) => {
  let r = Math.random() * l.reduce((a, b) => a + b.gewicht, 0)
  for (const x of l) { r -= x.gewicht; if (r < 0) return x }
  return l[l.length - 1]
}
interface Feld { grund: string; deko: Array<{ bild: string; x: number; y: number }>; extra: string[] }
const zufall = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)]
function feldWaehlen(seite: boolean): Feld {
  const b = gewichtet(BOEDEN), d = b.deko.filter(gb)
  // von der Seite immer gerade (Weichen sieht man dort nicht), oben und unten je ein Schmuck
  const g = seite ? GLEISBILDER[0] : gewichtet(GLEISBILDER)
  const deko = d.length ? g.platz.map(([x0, x1, y]) => ({ bild: zufall(d), x: x0 + Math.random() * (x1 - x0), y })) : []
  return { grund: b.grund, deko, extra: g.extra }
}
const F = { schotter: '#c2bbb0', schwelle: '#8b8074', schiene: '#4a4a4a' }
/** ein Gleis entlang eines Pfads wie im Gleisbau: Schotter, Schwellen, zwei Schienen (als Maske, damit sie auch in Kurven parallel bleiben) */
function GleisPfad({ d, id }: { d: string; id: string }) {
  return <>
    <defs>
      <mask id={id} maskUnits="userSpaceOnUse" x={-50} y={-50} width={500} height={400}>
        <path d={d} fill="none" stroke="#fff" strokeWidth={32} /><path d={d} fill="none" stroke="#000" strokeWidth={22} />
      </mask>
    </defs>
    <path d={d} fill="none" stroke={F.schotter} strokeWidth={64} />
    <path d={d} fill="none" stroke={F.schwelle} strokeWidth={52} strokeDasharray="9 11" />
    <path d={d} fill="none" stroke={F.schiene} strokeWidth={32} mask={`url(#${id})`} />
  </>
}
/** die Vorderseite einer Fahrzeugkarte: Gleisbau-Feld, das Fahrzeug in der Mitte auf dem Gleis */
function FahrzeugFeld({ m, feld }: { m: Motiv; feld: Feld }) {
  const id = useId().replace(/:/g, '')
  // der Fahrdraht auf der Höhe des Stromabnehmers: Oberkante des Bilds und sein Rand (gewählt)
  // Wagen haben keinen Stromabnehmer: dort hängt der Draht so hoch wie über der Libelle, mindestens 12 über dem Dach (seit 2026-12-06, Michael: «Ja, über alle Wagen an Elektroloks»)
  const wagen = /seite_wagen_/.test(m.url) && !/seite_wagen_steuer\./.test(m.url)
  const draht = wagen ? Math.min(DRAHT_LIBELLE, 196 - (m.h ?? 106) - 12) : 196 - (m.h ?? 106) + 3
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="size-full" aria-hidden="true">
      <image href={gb(feld.grund)} x={0} y={0} width={400} height={300} preserveAspectRatio="xMidYMid slice" />
      {feld.deko.map((d, i) => <image key={i} href={gb(d.bild)} x={d.x - 40} y={d.y - 40} width={80} height={80} preserveAspectRatio="xMidYMid meet" />)}
      {m.seite ? <>
        {/* von der Seite: das Fahrzeug steht in der Mitte auf einer Schiene */}
        <rect x={0} y={196} width={400} height={14} fill={F.schotter} />
        <rect x={0} y={194} width={400} height={5} fill={F.schiene} />
        <image href={m.url} x={200 - (m.l ?? 360) / 2} y={196 - (m.h ?? 106)} width={m.l ?? 360} height={m.h ?? 106} preserveAspectRatio="xMidYMax meet" />
        {/* über Elektroloks die Fahrleitung: Masten an den Rändern, Tragseil, Hänger und der Fahrdraht auf der Höhe des Stromabnehmers (seit 2026-12-06, Michael:
            «Eigentlich bräuchte es bei den Elektroloks noch Fahrleitungen also Fahrdraht oder?»); die Bilder füllen die Höhe, der Stromabnehmer reicht bis etwa y 93 (Rand des Bilds); Masse gewählt */}
        {/seite_(lok_(libelle|steinbock|adler|blitz)|wagen_)/.test(m.url) && (
          <g stroke="#3a3a3a" fill="none">
            {[6, 394].map((x) => <g key={x}><path d={`M${x} 199V${draht - 30}`} strokeWidth={6} /><path d={`M${x} ${draht - 18}H${x < 200 ? x + 26 : x - 26}`} strokeWidth={3} /></g>)}
            <path d={`M0 ${draht - 18}H400`} strokeWidth={1.5} />
            {[60, 120, 180, 240, 300, 360].map((x) => <path key={x} d={`M${x} ${draht - 18}V${draht}`} strokeWidth={1} />)}
            <path d={`M0 ${draht}H400`} strokeWidth={2.2} />
          </g>
        )}
      </> : <>
        {/* von oben: das Fahrzeug auf dem geraden Gleis in der Mitte, Weichen und Kurven daneben */}
        {feld.extra.map((d, i) => <GleisPfad key={i} d={d} id={`${id}e${i}`} />)}
        <GleisPfad d="M -10 150 L 410 150" id={`${id}h`} />
        <image href={m.url} x={200 - (m.l ?? 368) / 2} y={150 - (m.h ?? 110) / 2} width={m.l ?? 368} height={m.h ?? 110} preserveAspectRatio="xMidYMid meet" />
      </>}
    </svg>
  )
}

interface Karte { id: number; motiv: number; offen: boolean; gefunden: boolean; feld?: Feld }

function mischen<T>(a: T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}
function legen(paare: number, l: Motiv[]): Karte[] {
  const motive = mischen(l.map((_, i) => i)).slice(0, paare)
  const felder = new Map(motive.map((m) => [m, l[m].voll ? undefined : feldWaehlen(!!l[m].seite)]))
  return mischen(motive.flatMap((m) => [m, m])).map((motiv, id) => ({ id, motiv, offen: false, gefunden: false, feld: felder.get(motiv) }))
}

export default function ZugMemory() {
  const [paare, setPaare] = useState<number | null>(null)
  // nach der Menge die Art der Bilder (Michael, 2026-12-04: «Nach der Wahl der Menge soll man wählen ob man Rollmaterial oder Stimmungsbilder haben möchte»)
  const [sammlung, setSammlung] = useState<Sammlung | null>(null)
  const [karten, setKarten] = useState<Karte[]>([])
  // das Feld für das Bild der Wahl «Loks und Wagen», einmal je Besuch gezogen
  const [vorschauFeld] = useState(() => feldWaehlen(true))
  const [sperre, setSperre] = useState(false)
  // gezählte Züge: je zwei aufgedeckte Karten einer
  const [zuege, setZuege] = useState(0)
  const brett = useRef<HTMLDivElement | null>(null)
  const [mass, setMass] = useState({ b: 0, h: 0 })
  useEffect(() => {
    const el = brett.current
    if (!el) return
    const neu = () => setMass({ b: el.clientWidth, h: window.innerHeight })
    neu()
    const ro = new ResizeObserver(neu); ro.observe(el)
    window.addEventListener('resize', neu)
    // nach dem Drehen das Brett wieder ganz ins Bild
    const gedreht = () => window.setTimeout(() => { neu(); el.scrollIntoView({ block: 'start' }) }, 300)
    screen.orientation?.addEventListener?.('change', gedreht)
    return () => { ro.disconnect(); window.removeEventListener('resize', neu); screen.orientation?.removeEventListener?.('change', gedreht) }
  }, [karten.length])
  const konfetti = useRef<HTMLCanvasElement | null>(null)
  const lob = useRef<HTMLDivElement | null>(null)
  const fertig = karten.length > 0 && karten.every((k) => k.gefunden)

  useEffect(() => {
    if (!fertig) return
    if (paare) partieMerken('memory', punkteVon(paare, zuege), 100, `${paare * 2} Karten · ${sammlung === 'stimmung' ? 'Stimmungsbilder' : 'Loks und Wagen'} · ${zuege} Züge`)
    const t = window.setTimeout(() => {
      antwortTon('bestwert')
      if (konfetti.current) konfettiWerfen(konfetti.current)
      // das Lob ins Bild, auch wenn die Karten den Bildschirm füllen
      lob.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }, 350)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fertig])

  const starten = (n: number, sm: Sammlung) => {
    setPaare(n); setSammlung(sm); setKarten(legen(n, SAMMLUNGEN[sm])); setSperre(false); setZuege(0)
    // das Brett ganz ins Bild, damit es den Bildschirm nutzt
    window.setTimeout(() => brett.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 50)
  }
  const tippen = (k: Karte) => {
    if (sperre || k.offen || k.gefunden) return
    const offen = karten.filter((x) => x.offen && !x.gefunden)
    const neu = karten.map((x) => (x.id === k.id ? { ...x, offen: true } : x))
    setKarten(neu)
    if (offen.length !== 1) return
    setZuege((z) => z + 1)
    const a = offen[0]
    if (a.motiv === k.motiv) {
      antwortTon('richtig')
      window.setTimeout(() => setKarten((ks) => ks.map((x) => (x.motiv === k.motiv ? { ...x, gefunden: true } : x))), 300)
    } else {
      setSperre(true)
      window.setTimeout(() => { setKarten((ks) => ks.map((x) => (x.gefunden ? x : { ...x, offen: false }))); setSperre(false) }, FALSCH_MS)
    }
  }

  // Spalten: auf dem Handy 3 bei 6 Karten, sonst 4; breiter mehr
  // auf dem Handy hoch bei 48 und 64 Karten nur 4 Spalten, dafür mehr Zeilen (Michael, 2026-12-04: «Weniger Spalten dafür mehr Zeilen im Hochformat auf dem Mobile»)
  const klein = (paare ?? 0) > 8
  const abstand = klein ? 4 : 8
  const spalten = mass.b ? spaltenWaehlen((paare ?? 0) * 2, mass.b, mass.h - 16, abstand) : (klein ? 4 : 3)
  const motive = sammlung ? SAMMLUNGEN[sammlung] : ROLLMATERIAL
  return (
    <div className="px-4 pb-8">
      <Zurueck onClick={() => { window.location.hash = '#/spiele' }} text="Alle Spiele" />
      <SpielTitel titel="Memory">{paare === null && <p className="mt-1 leading-relaxed">Finde zwei gleiche Bilder. Tippe zwei Karten an. Sind sie gleich, bleiben sie offen.</p>}</SpielTitel>
      {paare === null ? (
        <>
          {/* wie beim Puzzle: leise Überschrift, Zahlen als weisse Knöpfe mit Rand (seit 2026-12-06, Michael: «Vergleiche? Einheitlich?»; vorher grosse Kacheln) */}
          <p className="mt-4 text-sm text-sbb-metal dark:text-sbb-storm">Wie viele Karten?</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {GROESSEN.map((n) => (
              <button key={n} type="button" onClick={() => { setPaare(n); setSammlung(null); setKarten([]) }} aria-label={`${n * 2} Karten`}
                      className="h-10 min-w-12 rounded-lg border border-sbb-cloud bg-white px-3 text-base font-bold tabular-nums hover:border-sbb-black dark:border-sbb-iron dark:bg-sbb-midnight dark:hover:border-sbb-white">
                {n * 2}
              </button>
            ))}
          </div>
          <p className="mt-6 text-sm text-sbb-metal dark:text-sbb-storm">Ab 4 Jahren, ohne Zeit. Am Schluss zählen die Züge: 100 Punkte, wenn jedes Paar beim ersten Versuch passt. Die Loks und Wagen sind erfunden.</p>
          <SpielVerlauf spiel="memory" zugeklappt />
        </>
      ) : !karten.length ? (
        <>
          <p className="mt-1 leading-relaxed">{paare * 2} Karten. Welche Bilder?</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:max-w-xl">
            {/* «Loks und Wagen» statt «Rollmaterial», das Bild eine Karte wie im Spiel: die Libelle auf einem Feld des Gleisbaus (seit 2026-12-06, Michael: «Bei Rollmaterial
                evtl ein anderer Begriff nehmen? Und das Bild auswechseln durch eines das vorkommt. Nicht auf weissem Hintergrund») */}
            {([['roll', 'Loks und Wagen', SEITE['../assets/gleisbau/zug/seite_lok_libelle.webp'], false], ['stimmung', 'Stimmungsbilder', STIMMUNG[0]?.url, true]] as const).map(([k, t, url, voll]) => (
              <button key={k} type="button" onClick={() => starten(paare, k)} className="kachel kachel-link flex flex-col overflow-hidden text-left">
                <span className="flex aspect-[4/3] w-full items-end">
                  {voll ? url && <img src={url} alt="" className="size-full object-cover" />
                    : url && <FahrzeugFeld m={{ url, wort: 'Libelle', voll: false, seite: true, ...groesse('lok_libelle', true) }} feld={vorschauFeld} />}
                </span>
                <span className="px-3 py-2 font-bold">{t}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setPaare(null)} className="mt-6 text-sm text-sbb-metal underline underline-offset-2 dark:text-sbb-storm">Andere Grösse</button>
        </>
      ) : (
        <>
          <div ref={brett} className="relative mt-4 grid scroll-mt-2" style={{ gap: abstand, gridTemplateColumns: `repeat(${spalten}, minmax(0, 1fr))` }}>
            {karten.map((k) => {
              const zu = !k.offen && !k.gefunden
              const { url, wort, voll } = motive[k.motiv]
              return (
                <button key={k.id} type="button" onClick={() => tippen(k)} aria-label={zu ? 'Verdeckte Karte' : wort}
                        className="aspect-[4/3] [perspective:600px]">
                  <span className={`relative block size-full transition-transform duration-300 [transform-style:preserve-3d] motion-reduce:transition-none ${zu ? '' : '[transform:rotateY(180deg)]'}`}>
                    {/* Rückseite: Karmin mit der Bildmarke */}
                    <span className={`absolute inset-0 flex items-center justify-center bg-sbb-red [backface-visibility:hidden] ${klein ? 'rounded-md' : 'rounded-xl'}`} style={{ boxShadow: KARTE_SCHATTEN }}>
                      {/* seit 2026-12-06 nur das Zeichen auf dem Karmin der Karte, ohne das Quadrat des App-Symbols, das im Dunkeln ein anderes Karmin hat (Michael: «Neues
                          Logo drin aber zwei Rottöne. Bitte richtiges übernehmen») */}
                      <Zeichen grund="var(--color-sbb-red)" klasse="h-[62%] w-auto" />
                    </span>
                    {/* Vorderseite: das Fahrzeug auf einem Gleis, ein Stimmungsbild über die ganze Karte */}
                    <span className={`absolute inset-0 flex flex-col justify-end overflow-hidden bg-white [backface-visibility:hidden] [transform:rotateY(180deg)]
                                      ${klein ? 'rounded-md' : 'rounded-xl'}`} style={{ boxShadow: KARTE_SCHATTEN }}>
                      {voll || !k.feld ? <img src={url} alt="" className="size-full object-cover" /> : <FahrzeugFeld m={motive[k.motiv]} feld={k.feld} />}
                    </span>
                  </span>
                </button>
              )
            })}
            <canvas ref={konfetti} className="pointer-events-none absolute inset-0 size-full" aria-hidden="true" />
          </div>
          {fertig ? (
            <div ref={lob} className="mt-6 text-center" aria-live="polite">
              <p className="text-3xl font-bold">Super gemacht!</p>
              <p className="mt-2 text-sbb-metal dark:text-sbb-storm">{paare} Paare in {zuege} Zügen · {punkteVon(paare, zuege)} Punkte</p>
              <div className="mt-4 flex justify-center gap-3">
                <button type="button" onClick={() => starten(paare, sammlung ?? 'roll')} aria-label="Nochmals spielen"
                        className="flex size-16 items-center justify-center rounded-full bg-sbb-red text-3xl font-bold text-white">↻</button>
                <button type="button" onClick={() => setPaare(null)} aria-label="Andere Grösse"
                        className="flex size-16 items-center justify-center rounded-full border border-sbb-cloud bg-white text-xl dark:border-sbb-iron dark:bg-sbb-midnight">▦</button>
              </div>
              <div className="text-left"><SpielVerlauf spiel="memory" /></div>
            </div>
          ) : (
            <button type="button" onClick={() => setPaare(null)} className="mt-6 text-sm text-sbb-metal underline underline-offset-2 dark:text-sbb-storm">Andere Grösse</button>
          )}
        </>
      )}
    </div>
  )
}

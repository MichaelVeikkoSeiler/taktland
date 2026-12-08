import { istDunkel, useDunkel } from '../einstellungen'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { Line2 } from 'three/examples/jsm/lines/Line2.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js'
import { bodenbedeckungLaden, holen, holenBinaer, indexLaden, kartengrundLaden, seenLaden, sehenswertLaden, szeneLaden } from '../daten'
import { lampenBauen, LICHT_FERN, type Strassenlampen } from './Strassenlicht'
import { anteilStunde, AUSSTEIGEN_DAUER_S, AUSSTEIGEN_HOECHSTENS, AUSSTEIGEN_RAUS_M, AUSSTEIGEN_TAKT_S, EINSTEIGEN_ANTEIL, EINSTEIGEN_M, EINSTEIGEN_WIEDER_S, GEHEN_MS, type Geher, gehweg, geherAuf, kleidFarbe, menschForm, SCHIRM_ANTEIL, schirmFarbe, schirmForm, type OffeneTuer, perronBei, TROTTOIR_M, TUER_AUF_NACH_S, TUER_BEWEGT_S, TUER_HALT_AB_S, TUER_ZU_VOR_S, WANDERER_JE_KM, wartende, wegBei, zufall as menschZufall } from './Menschen'
import { FLUGZEUG_DAUER_S, FLUGZEUG_HOEHE_M, FLUGZEUG_MS, FLUGZEUG_SPITZE_S, flugzeugForm, HELIKOPTER_HOEHE_M, HELIKOPTER_MS, helikopterForm } from './Flugzeug'
import { bauartNetze, type BrueckenArtEintrag, type Kandidat, zuordnen } from './Bauart'
import { LKW_LANG_M, LKW_BREIT_M, lkwFarbe, lkwForm, STRASSE_RETUSCHE_AB_M, STRASSE_RETUSCHE_PLUS_M, AUTO_KEGEL_BREIT_M, AUTO_KEGEL_HELL, AUTO_KEGEL_INNEN_M, AUTO_KEGEL_LANG_M, kegelArt, AUTO_RETUSCHE_BEIDE_M, AUTO_RETUSCHE_EINWEG_M, autoBei, autoForm, type AutoKette, type AutoPlatz, autoLichter, autoRundeLichter, autoDoppelLichter, autoHeck, autoHeckArt, HECK_ARTEN, FUSS_MS, FUSS_VOR_M, fussgaenger, fussWeg, type Halt, HALT_HOECHSTENS, HALT_HUPE, HALT_JE_S, HALT_NAH_M, stauRechnen, type Verzug, fahrbahnMessen, fahrbahnRetusche, kettenBauen, kmhAuf, netzBauen, weiterNach, spurLage, bogen, type SpurLage, KURVE_HALB_M, faedelnZwischen, faedelnStart, faedelnLage, FAEDELN_AUS_M, istVerbindung, spurLageVor,
  AUTO_ANFAHREN, AUTO_BREMSEN, VORTRITT_M, HALT_VOR_KREUZUNG_M, VORTRITT_HOECHSTENS_S, FOLGE_ABSTAND_M, AutoRaster, type AutoBild, korridorPlatz, ueberlappt, KORRIDOR_LUECKE_M, blockadeLoesen, lackFarbe, retuscheZurueck, autoArt, autoCabrio, AUTO_ARTEN, AUTO_CABRIO, type AutoArt, AUTO_ART_LANG_M, AUTO_ART_BREIT_M } from './Autos'
import { bahnQuerschnitt, belagFaktor, brueckeAnschliessen, brueckenMaterialien, deckSuche, type BrueckenStueck, gleisPlatten, type QuerStelle, querschnittNetzeBauen, type Retusche, retuschieren, type Streifen, strassenHalbe, strassenQuerschnitt } from './Bruecken'
import { type AutoStueck, autosLaden, brueckenLaden, gleisLaden, type GleisStueck, mastenLaden, strassenlichtLaden, ausschnittLaden, type BaumKachel, feinHoehe, feinLaden, type GebaeudeKachel, gelaendeIndex, KEINE_HOEHE, luftbildLaden, nahbildLaden, type Raster, ohneLeeres, probeDa, probeLaden, SCHARF_KACHEL_M, umweltGanz, wanderwegeLaden, scharfBild, scharfHoehe, scharfLaden, schweiz3dLaden, seegrundLaden, felsLaden, waldmischungLaden } from '../gelaende'
import { lv95, useBrilleMoeglich, wgs } from '../relief'
import { himmelsrichtung, jetztInDerSchweiz, schweizerZeit, type Sonnenstand, sonnenstand, uhrzeit } from '../sonne'
import { imGebiet, type Pool, schweiz11Laden } from '../schweiz11'
import type { SeenDaten, SehenswertDaten } from '../typen'
import { Ladebalken } from './Ladebalken'
import { Ladefehler } from './Ladefehler'
import { Zurueck } from './Zurueck'
import { useEchtesVollbild, VollbildKnopf } from './Netzkarte'
import { fensterLicht, fensterNacht, gebaeudeFarben, gebaeudeFlaechen, gebaeudeMaterial, istWandFarbe, lichtAnteil } from '../gebaeudeBild'
import { abfahrtsPfiff, AUTO_SPITZE_S, autoKlangLaden, autoVorbei, HELIKOPTER_DAUER_S, HELIKOPTER_SPITZE_S, helikopterZeigen, hupe, knopfTon, propellerZeigen, schiffshorn, stummSetzen, umgebungHoeren, useStumm, umgebungHoerenAus, type VorbeiZug, wetterGeraeusch, wetterGeraeuschAus, zuegeHoeren, zuegeHoerenAus } from '../audio'
import { istNadel, NADEL_BREITE, NADEL_HOEHE } from '../baumart'
import { aeste, laubSaison, laubSchatten, laubTagSetzen, nurKrone } from './Laub'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { messungVon, NASS_AB_MM, type Station, staerkeAus, stationenBei, type Wetter, type Wind } from '../wetter'
import { niederAusStunde, type WindStunde } from '../wind'
import { type WindPlatz, windBei, windFrueher, windPlaetze } from '../windhosen'
import { haltVerspaetung, haltZeiten, jetztImFahrplan, szenenZeit, zugPlan, zugTest, type ZugFahrt, type ZugIndex, zugIndexLaden, type ZugNetz, zugNetzLaden, type ZugStelle, zugStelle, zuegeLaden, wegStelle, kopplungFinden, fluegelFinden, fluegelWeg, gekoppeltWeg, type Kopplung } from '../zuege3d'
import { ECHTZEIT_ALLE_MS, echtzeitHolen, echtzeitStand } from '../echtzeit'
import { planText, rueckkehr, rueckkehrMerken, type Rueckkehr } from '../mitfahren'
import { type Fahrweg, lageBei, wegEnde } from '../fahrt'
import { ZUG_BREITE, ZUG_HOEHE, ZUG_LOK_M, ZUG_LUECKE_M, ZUG_MASS_BREITE, ZUG_WAGEN, ZUG_WAGEN_M, tuerStellen, zugFormen } from './ZugForm'
import { drahtStoff as drahtStoffBauen, FAHRLEITUNG_FARBE, fahrleitungsDraehte, fahrleitungsMast } from './Fahrleitung'
import { SCHIFF_M, schiffForm } from './SchiffForm'
import { type Schiffe, schiffBei, schiffeLaden } from '../schiffe3d'
import { bewoelkung, bewoelkung3d, niederschlagBei, wolken3dStunde, wolkenLaden, wolkenStunde } from '../wolken'
import { BALLEN_HOECHSTENS, BALLEN_HOECHSTENS_HANDY, WOLKEN_HOEHE_M, wolkenBallen } from './WolkenBild'
import { type Niederschlag, niederschlagBauen, type Saeule } from './Niederschlag'
import { type VierWindhosen, vierWindhosenBauen } from './Windhose'
import { perronNetz, perronsIn, perronsLaden } from './Perrons'
import { deckeAufBild, deckenIn, unterDecke, type Decke } from './Decken'
import { Abschnitt } from './Anleitung'
import { type Sternenhimmel, sternenhimmelBauen } from './Sternenhimmel'
import { QrCode } from './Raum'
import { Stern } from './Stern'
import { type Andere, type Lage, type Punkt, type Stand, type Zeichnung, useZuZweit } from '../zuzweit'
import Wischen from './Wischen'
import { raumEroeffnen } from '../spielraum'
import { himmelNacht, sternSicht } from '../sterne'
import { sprache, t as tr, zahlOrt } from '../sprache'
import { AnleitungEn, QuellenEn } from './Schweiz3DEn'

/**
 * «3D Schweiz» (Michael, 2026-10-18: «die Berge und Täler der Schweiz besser erkunden … von der ganzen Schweiz bis ins
 * Quartier eines Bergdorfes»): drei Stufen. Die ganze Schweiz aus der Übersicht (data/schweiz3d, Gelände auf 500 m, Luftbild
 * auf 100 m), darin ein Feld von 20 km wählen und eintauchen (Gelände auf 50 m, Luftbild auf 10 m), darin ein Feld von 4 km
 * (feines Gelände auf 10 m und Nahbild auf 2,5 m, wo es sie gibt: bis 500 m neben den Bahnlinien; sonst bleibt es bei 50 m).
 *
 * Gewählt wird ein Quadrat, keine Region und kein Tal: wo ein Tal oder eine Region beginnt und endet, steht in keiner
 * unserer Quellen. Was die Karte zum Feld nennt, steht in den Daten: Orte der Landeskarte, Gipfel, Seen, der Kanton der Mitte.
 */

type Stufe = 'schweiz' | 'gross' | 'mittel' | 'region' | 'ort' | 'nah'
/** die Stufen von aussen nach innen; «gross» ist das Gebiet von 80 km zwischen der Schweiz und der Region (Michael, 2026-10-29:
 *  «noch eine Zoom-Stufe mit Seitenlänge 80 km») */
const STUFEN: Stufe[] = ['schweiz', 'gross', 'mittel', 'region', 'ort', 'nah']
/** Tag nach Schweizer Zeit für das Sonntagsfahrverbot der Lastwagen */
const SONNTAG_FMT = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Zurich', weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric' })
/** Ostersonntag (gregorianisch, Anonymer Algorithmus) als Tag im Jahr nach UTC-Mitternacht */
function ostern(j: number): number {
  const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const monat = Math.floor((h + l - 7 * m + 114) / 31), tag = ((h + l - 7 * m + 114) % 31) + 1
  return Date.UTC(j, monat - 1, tag)
}
/** Sonntag oder Feiertag, an dem das Sonntagsfahrverbot gilt (Michael, 2026-11-15: «Da Feiertage gelten in der Schweiz auch als Sonntage»):
 *  Neujahr, Karfreitag, Ostermontag, Auffahrt, Pfingstmontag, 1. August, Weihnachten, Stephanstag, nach Schweizer Zeit */
function fahrverbotTag(ms: number): boolean {
  const t = Object.fromEntries(SONNTAG_FMT.formatToParts(new Date(ms)).map((x) => [x.type, x.value]))
  if (t.weekday === 'Sun') return true
  const j = Number(t.year), mo = Number(t.month), d = Number(t.day)
  if ((mo === 1 && d === 1) || (mo === 8 && d === 1) || (mo === 12 && (d === 25 || d === 26))) return true
  const tagMs = Date.UTC(j, mo - 1, d), o = ostern(j), T = 86400_000
  return [-2, 1, 39, 50].some((n) => tagMs === o + n * T)
}
/* seit 2026-11-02 128 km, 64 km, 16 km, 4 km und 1 km (Michael: «Bitte Ausschnitte so machen: 1km, 4km, 16km, 64, 128km»; vorher 80, 20, 4, 1):
   «gross» 128 km, «mittel» 64 km, «region» 16 km */
/** in der Schweiz und in den Gebieten von 128 und 64 km gibt es keine Wanderwege, Züge und Schiffe (erst ab 16 km) und keine
 *  angesetzten Stücke */
/** Tunnel von seiner Seite: so viel grösser als sein Verlauf muss das Feld sein, dazu das Raster der Stufe darüber (gewählt) */
const TUNNEL_RAND = 1.15
/** gestrichelter Verlauf eines Tunnels: Karmin, Breite in Bildpunkten, Strich und Lücke als Anteil der Breite des Modells (gewählt) */
/** Namen der Gewässer: Helligkeit als Anteil der Helligkeit des Wassers im Luftbild, Sättigung mal (gewählt); wie viele Seen und Flüsse höchstens im Modell */
/** die Retusche unter Brücken ist breiter als die gezeichnete Brücke: die Klasse in swissTLM3D nennt oft nur die Fahrbahn (die Kornhausbrücke
 *  in Bern ist eine «6m Strasse», auf dem Luftbild mit Trottoirs und Tram etwa dreimal so breit); halbe Breite mal so viel und so viel dazu,
 *  bei Gleisen so viel über die Platte hinaus (gewählt) */
const RETUSCHE_STRASSE_MAL = 1.5, RETUSCHE_STRASSE_PLUS_M = 3, RETUSCHE_GLEIS_PLUS_M = 2
const GEWAESSER_HELL = 0.5, GEWAESSER_SATT = 1.3
/** ist ein See dunkler als das (Helligkeit in HSL), wird sein Name um so viel heller statt dunkler (gewählt) */
const GEWAESSER_DUNKEL = 0.22, GEWAESSER_HELLER = 0.32
/** so viele Felder je Seite hat das Raster, in dem der Name eines Sees seine Mitte im Bild sucht (gewählt) */
const GEWAESSER_RASTER = 48
/** so viel unten im Bild liegt unter der Suche und den Knöpfen (gewählt) */
const GEWAESSER_UNTEN_PX = 60
/** so viel Platz braucht der Name eines Sees um seine Mitte, in seiner Breite und Höhe (0,5 genau; gewählt) */
const GEWAESSER_PLATZ = 0.62
const GEWAESSER_SEEN_HOECHSTENS = 12, GEWAESSER_FLUESSE_HOECHSTENS = 6
const STRICH_FARBE = '#a8102e'
const STRICH_PX = 3
const STRICH_ANTEIL = 0.012
const STRICH_LUECKE = 0.008
const grob = (s: Stufe) => s === 'schweiz' || s === 'gross' || s === 'mittel'
/** Züge erst in den Feldern von 4 km und 1 km (Michael, 2026-11-16: «Dafür müssen die Züge nicht bereits bei 16km-Stufe sichtbar werden»), Schiffe weiter ab 16 km */
const zugFern = (s: Stufe) => grob(s) || s === 'region'
/** Grösse des Felds, das man in einer Stufe wählt, und das Raster, auf das es rückt; in der Stufe «nah» wählt man nichts mehr
 *  (Michael, 2026-10-19: «noch eine Ausschnittsgrösse mehr im Detail») */
const FELD_M: Record<Exclude<Stufe, 'nah'>, number> = { schweiz: 128_000, gross: 64_000, mittel: 16_000, region: 4_000, ort: 1_000 }
const RASTER_M: Record<Exclude<Stufe, 'nah'>, number> = { schweiz: 8_000, gross: 4_000, mittel: 2_000, region: 1_000, ort: 250 }
const KARMIN = '#a8102e'

interface Uebersicht { ost: number; nord: number; m: number; breite: number; hoehe: number; quelle_gelaende: string; quelle_luftbild: string }
/** rahmen: welches Rechteck das Bild zeigt (Ost und Nord der Ecke links oben, Breite und Höhe in Metern) */
interface Gelaende {
  raster: Raster; h: Float32Array; bild: HTMLCanvasElement; rahmen: { e0: number; n1: number; b: number; h: number }; quellen: string[]; hinweis?: string
  /** was unter Brücken retuschiert ist (Bruecken.ts), für die Dächer darüber (gebaeudeNetz) */
  retusche?: Retusche[]
  /** über gemessenem Seegrund die Höhe der Seeoberfläche laut Geländemodell (sonst NaN); h bleibt dort die Oberfläche (seegrundSetzen) */
  wasser?: Float32Array
  /** der Grund des Sees je Feld, wo wasser gilt (swissBATHY3D), nur für den Schnitt in den Wänden */
  seegrund?: Float32Array
  /** die Seen mit gemessenem Grund in diesem Stück */
  seen?: string[]
  /** die Höhe des Felses unter dem Lockergestein je Feld (swissBEDROCK), NaN ohne Angabe (untergrundSetzen) */
  fels?: Float32Array
}
interface Feld { e: number; n: number; seite: number }
type Seite = 'n' | 'o' | 's' | 'w'
/** was die Schalter ein- und ausschalten */
type Schalter = 'hoehen' | 'orte' | 'gipfel' | 'wandern' | 'gebaeude' | 'baeume' | 'sonne' | 'wind' | 'zuege' | 'schiffe' | 'autos' | 'menschen' | 'wolken' | 'stehen'
/** Ein Feld und was an seinen Seiten angesetzt ist (Michael, 2026-10-20: «An den Wänden ein Plus und oder ein Minus … zum
 *  Erweitern resp. reduzieren der Kacheln»): je Stück ein Gelände, Schlüssel «di_dj» in Feldern Ost und Nord vom Anker */
interface Bestand { anker: Feld; teile: Map<string, Gelaende>; di: [number, number]; dj: [number, number] }
/** so viele Stücke je Richtung und im Ganzen; jedes hat sein eigenes Bild von bis zu 4096 × 4096 Bildpunkten, das die
 *  Grafik des Geräts halten muss (etwa 85 MB). Die Grenze ist eine Annahme, nicht gemessen: auf dem Handy 4, sonst 9 */
const JE_RICHTUNG = 3
/** läuft gerade eine Sitzung in der Brille (für die Grösse der Bilder beim Laden) */
let inDerBrille = false
/** auf Augenhöhe: Abstände für die Geräusche in Metern der Wirklichkeit, nicht des Tischs */
let stehenAn = false
/** Materialien einer Stufe erst wegräumen, wenn die nächste gezeichnet ist (Michael, 2026-10-22, Brille: nach dem zweiten
 *  Eintauchen stand ein Bild vor den Augen und drehte mit dem Kopf): three.js behält ein übersetztes Programm der Grafik nur,
 *  solange ein Material es braucht; räumt die alte Stufe zuerst alles weg, übersetzt die neue alle Programme nochmals, die Seite
 *  steht dabei Sekunden still und die Brille zeigt so lange ihr letztes Bild. Die Wartezeit ist gewählt */
const MATERIAL_WEG_MS = 4000
/** so lange steht ein kurzer Hinweis im Bild (Michael, 2026-11-08: «Evtl für 3 Sek. Einblenden»), danach weg */
const HINWEIS_KURZ_MS = 3000
const spaeterWeg = (materialien: Array<THREE.Material | undefined>) => {
  setTimeout(() => { for (const m of materialien) m?.dispose() }, MATERIAL_WEG_MS)
}
/** ein Tablet: Touch und die kürzere Seite des Bildschirms ab 700 Bildpunkten (wie bei hoechstens und den Schatten) */
/** am Desktop (Maus): die Knöpfe unten rechts 1,3-mal so gross, «Eintauchen» darüber (Michael, 2026-11-11: «Eintauchen beim Desktop unten rechts
 *  oberhalb der Icons. Alle Icons ca 130% vergrössern auf dem Desktop») */
const istDesktop = () => matchMedia('(hover: hover) and (pointer: fine)').matches
const DESKTOP_KNOPF_MASS = 1.3
/** zwei Tipps so kurz nacheinander gelten auf Touch als Doppeltipp zum Eintauchen (gewählt) */
/** Knöpfe im Bild: an eingedrückt mit Schatten nach innen, aus erhaben mit Schatten nach aussen; an ist das Zeichen 30° gegen den Uhrzeigersinn
 *  gedreht (Michael, 2026-11-14: «Icon müssen klarer aktiv resp nicht aktiv sein …», für die Reihe unten «Ja gerne») */
const KNOPF_AN = 'border-sbb-anthracite bg-sbb-anthracite text-white shadow-[inset_0_2px_5px_rgba(0,0,0,0.7)] transition-shadow'
const KNOPF_AUS = 'border-sbb-cloud bg-white/90 text-sbb-black shadow-[0_1px_3px_rgba(0,0,0,0.45)] transition-shadow dark:border-sbb-iron dark:bg-sbb-midnight/90 dark:text-sbb-white'
const gedreht = (an: boolean) => (an ? { transform: 'rotate(-30deg)' } : undefined)
const DOPPELTIPP_MS = 450
const istTablet = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) >= 700
/** iPhone und iPad (das iPad meldet sich als Mac, aber mit Touch) */
const istIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
/**
 * sparsam mit dem Speicher der Grafik: seit 2026-11-28 auch auf Tablets und jedem iPad wie auf dem Handy (höchstens 4 Stücke, weniger Bäume, Autos, Menschen und
 * Wolken, Bilder und Schatten 2048), vorher nur auf Handys (Michael, iPad Pro 12,9 Zoll, 4. Generation: «Die Grafik des Geräts hat aufgegeben, wohl weil ihr der
 * Speicher ausging»; Safari gibt einer Seite auf dem iPad weniger Grafikspeicher als ein Desktop)
 */
const knapp = () => matchMedia('(pointer: coarse)').matches || istIOS()
const hoechstens = () => (knapp() ? 4 : 9)
const hoechstensFelder = hoechstens
/** kurzes Hupen bei einer Vorbeifahrt: an Autobahnen und auf anderen Strassen seltener; langes Hupen nur an Autobahnen im Stau, wenn ein Auto dort
 *  länger als STAU_HUPE_AB_S steht, je Sekunde mit STAU_HUPE_JE_S (Michael, 2026-11-17: «Langes Hupen … nur bei Autobahnen, bei Stau. Und kurzes
 *  Hupen, auch auf der Autobahn oder auch bei anderen Straßen, aber dort nicht so oft»); alles gewählt */
const AUTO_HUPE_ANTEIL = 0.08, STRASSE_HUPE_ANTEIL = 0.025, STAU_HUPE_AB_S = 5, STAU_HUPE_JE_S = 0.08

const einzeln = (anker: Feld, g: Gelaende): Bestand => ({ anker, teile: new Map([['0_0', g]]), di: [0, 0], dj: [0, 0] })
const teilFeld = (b: Bestand, di: number, dj: number): Feld => ({ e: b.anker.e + di * b.anker.seite, n: b.anker.n + dj * b.anker.seite, seite: b.anker.seite })
const imRaster = (r: Raster, e: number, n: number) => e >= r.ost && e <= r.ost + r.breite * r.m && n <= r.nord && n >= r.nord - r.hoehe * r.m
/** nah am Boden keine Namen von Orten, Gipfeln und Gewässern (Michael, 2026-11-16, Bildschirmfoto auf einem Perron in Luzern mit «Luzern» und «Reuss»:
 *  «Aus solchen Perspektiven bitte Gewässer und Orts sowie Gipfelnamen ausblenden»): die Kamera höchstens so hoch über dem Gelände unter ihr (gewählt); nicht in der Brille */
const NAMEN_NAH_M = 150
/** Zeichnen zu zweit: höchstens so viele Zeichnungen und Punkte je Zeichnung, Länge des Worts einer Stecknadel; ein Tipp so nahe am ersten Punkt (Anteil der Weite
 *  des Modells) schliesst eine Fläche; Grösse der Nadel, Breite der Linie und Deckkraft der Fläche (alles gewählt) */
const ZEICHNEN_HOECHSTENS = 40, ZEICHNEN_PUNKTE = 60, ZEICHNEN_TEXT_LAENGE = 20, ZEICHNEN_SCHLIESSEN = 0.03
const ZEICHNEN_NADEL = 0.035, ZEICHNEN_PX = 3, ZEICHNEN_FLAECHE_DECKT = 0.25
function namenZuNah(b: Bestand, wurzel: THREE.Object3D, kamera: THREE.Camera, brille: boolean) {
  if (brille) return false
  const l = wurzel.userData.lage as { cE: number; cN: number } | undefined
  if (!l) return false
  const p = wurzel.worldToLocal(kamera.getWorldPosition(new THREE.Vector3()))
  const h = bestandHoehe(b, l.cE + p.x * 1000, l.cN - p.z * 1000)
  return Number.isFinite(h) && p.y * 1000 - h < NAMEN_NAH_M
}
/** Höhe an einer Stelle aus dem Stück, in dem sie liegt, sonst am Rand des ersten */
function bestandHoehe(b: Bestand, e: number, n: number) {
  for (const t of b.teile.values()) if (imRaster(t.raster, e, n)) return hoeheIm(t, e, n)
  return hoeheIm(b.teile.values().next().value!, e, n)
}
/** das Bild der Stücke darunter auf eine Leinwand ab Ost e0, Nord n1, s Bildpunkte je Meter */
function unterZeichnen(g: CanvasRenderingContext2D, b: Bestand, e0: number, n1: number, s: number) {
  for (const t of b.teile.values()) g.drawImage(t.bild, (t.rahmen.e0 - e0) * s, (n1 - t.rahmen.n1) * s, t.rahmen.b * s, t.rahmen.h * s)
}
/** was unter einem Feld liegt: die Stücke der Stufe darüber, wo sie es ganz decken, sonst eine Region um das Feld */
async function unterFuer(f: Feld, unter: Bestand | null): Promise<Bestand> {
  const ecken = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, c]) => [f.e + a * f.seite * 0.499, f.n + c * f.seite * 0.499])
  if (unter && ecken.every(([e, n]) => [...unter.teile.values()].some((t) => imRaster(t.raster, e, n)))) return unter
  const r = { e: Math.round(f.e / RASTER_M.mittel) * RASTER_M.mittel, n: Math.round(f.n / RASTER_M.mittel) * RASTER_M.mittel, seite: FELD_M.mittel }
  return einzeln(r, await regionLaden(r))
}
interface Zusatz {
  sw: SehenswertDaten; seen: SeenDaten; orte: Array<{ name: string; klasse: number; lage: [number, number]; einwohner_gemeinde?: number }>; pool: Pool
  /** Ortschaften und Weiler aus swissTLMRegio: Name, Ost, Nord, Rang (data/schweiz3d/orte.json) */
  ortschaften: Array<[string, number, number, number]>
  /** Flüsse mit Namen aus swissTLMRegio (data/kartengrund.json), für die Namen der Gewässer */
  fluesse?: Array<{ k: number; name?: string; start: [number, number]; d: number[] }>
}

/* ---------- Daten ---------- */

async function uebersichtLaden(): Promise<Gelaende> {
  const ix = await holen<Uebersicht>('data/schweiz3d/index.json')
  const gepackt = await holenBinaer('data/schweiz3d/hoehen.hgz')
  const roh = await new Response(new Blob([gepackt]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const u = new Uint16Array(roh)
  const bild = await createImageBitmap(new Blob([await holenBinaer('data/schweiz3d/luftbild.jpg')], { type: 'image/jpeg' }))
  const c = document.createElement('canvas')
  c.width = Math.min(4096, bild.width); c.height = Math.round(c.width * bild.height / bild.width)
  c.getContext('2d')!.drawImage(bild, 0, 0, c.width, c.height)
  // auch in der ganzen Schweiz der Seegrund (Michael, 2026-10-25: «Seegrund auch in der ganzen Schweiz einbauen»), ohne Fels: die Wände
  // liegen dort fast überall im Ausland, wo swissBEDROCK nichts angibt
  return seegrundSetzen({ raster: { ost: ix.ost, nord: ix.nord, m: ix.m, breite: ix.breite, hoehe: ix.hoehe }, h: Float32Array.from(u), bild: c,
           rahmen: { e0: ix.ost, n1: ix.nord, b: ix.breite * ix.m, h: ix.hoehe * ix.m }, quellen: [tr(ix.quelle_gelaende), tr(ix.quelle_luftbild)] })
}

async function regionLaden(f: Feld): Promise<Gelaende> {
  // ein Feld mehr als die Seite: so stossen angesetzte Stücke ohne Lücke aneinander
  const { raster_m: rm } = await gelaendeIndex()
  const a = await ausschnittLaden({ ost: f.e - f.seite / 2, nord: f.n + f.seite / 2, m: rm, breite: f.seite / rm + 1, hoehe: f.seite / rm + 1 })
  const lb = await luftbildLaden(a.raster)
  const { ost, nord, m, breite, hoehe } = a.raster
  const c = document.createElement('canvas')
  c.width = c.height = 2048
  const g = c.getContext('2d')!
  g.fillStyle = '#d8d5c2'; g.fillRect(0, 0, c.width, c.height)
  const sx = c.width / (breite * m), sy = c.height / (hoehe * m)
  for (const k of lb?.kacheln ?? []) {
    g.drawImage(k.bild, (k.ex * lb!.kachel_m - ost) * sx, (nord - (k.ny + 1) * lb!.kachel_m) * sy, lb!.kachel_m * sx, lb!.kachel_m * sy)
  }
  // schärfer, wo daten.taktland.ch die Details hat: je Kilometer so viele Bildpunkte, wie die Leinwand fasst
  const d = await schweiz3dLaden(ost, nord - hoehe * m, ost + breite * m, nord, Math.ceil(sx * 1000), true).catch(() => null)
  for (const k of d?.bilder ?? []) g.drawImage(k.bild, (k.ke * 1000 - ost) * sx, (nord - (k.kn + 1) * 1000) * sy, 1000 * sx, 1000 * sy)
  return untergrundSetzen({ raster: a.raster, h: Float32Array.from(a.h), bild: c, rahmen: { e0: ost, n1: nord, b: breite * m, h: hoehe * m },
           quellen: [tr(a.quelle), d?.bilder.length ? tr('{q}, hier auf etwa {m} m, Aufnahmen {jahre}', { q: tr(d.quelle_bild), m: Math.round(1 / sx), jahre: d.bildJahre.join(', ') })
             : lb ? tr('SWISSIMAGE (swisstopo), auf 10 m gemittelt, Aufnahmen {jahre}', { jahre: lb.jahre.join(', ') }) : tr('ohne Luftbild')] })
}

/** Gebiete von 128 und 64 km (bis 2026-11-02 eines von 80 km, Michael, 2026-10-29: «eine Zoom-Stufe mit Seitenlänge 80 km»), das Gelände
 *  der Kacheln (50 m) auf jeden vierten oder zweiten Punkt ausgedünnt, also 200 oder 100 m, und das Luftbild auf 4096 Bildpunkte, etwa 20 m (auf dem Handy 2048, etwa 40 m); ohne die Details von
 *  daten.taktland.ch, die wären hier je 10 km einige MB. Raster und Bildgrösse gewählt, damit die Grafik es hält */
async function grossLaden(f: Feld, schritt = 2): Promise<Gelaende> {
  const { raster_m: rm } = await gelaendeIndex()
  const a = await ausschnittLaden({ ost: f.e - f.seite / 2, nord: f.n + f.seite / 2, m: rm, breite: f.seite / rm + 1, hoehe: f.seite / rm + 1 })
  const m = rm * schritt, breite = f.seite / m + 1
  const h = new Float32Array(breite * breite)
  for (let j = 0; j < breite; j++) for (let i = 0; i < breite; i++) h[j * breite + i] = a.h[j * schritt * a.raster.breite + i * schritt]
  const raster = { ost: a.raster.ost, nord: a.raster.nord, m, breite, hoehe: breite }
  const leinwand = hoechstens() === 4 ? 2048 : 4096
  // nur so viele Bildpunkte je Kachel, wie die Leinwand zeigt (die gröberen Fassungen aus luftbild_grob)
  const lb = await luftbildLaden(raster, undefined, leinwand)
  const c = document.createElement('canvas')
  c.width = c.height = leinwand
  const g = c.getContext('2d')!
  g.fillStyle = '#d8d5c2'; g.fillRect(0, 0, c.width, c.height)
  const sx = c.width / (breite * m), sy = c.height / (breite * m)
  for (const k of lb?.kacheln ?? []) {
    g.drawImage(k.bild, (k.ex * lb!.kachel_m - raster.ost) * sx, (raster.nord - (k.ny + 1) * lb!.kachel_m) * sy, lb!.kachel_m * sx, lb!.kachel_m * sy)
  }
  return untergrundSetzen({ raster, h, bild: c, rahmen: { e0: raster.ost, n1: raster.nord, b: breite * m, h: breite * m },
           quellen: [tr('{q}, hier jeder {n} Punkt, also {m} m', { q: tr(a.quelle), n: schritt === 2 ? tr('zweite') : tr('{n}.', { n: schritt }), m }),
             lb ? tr('SWISSIMAGE (swisstopo), hier auf etwa {m} m, Aufnahmen {jahre}', { m: Math.round(1 / sx), jahre: lb.jahre.join(', ') }) : tr('ohne Luftbild')] })
}

/** Ort: 4 km im 10-m-Raster; feines Gelände und Nahbild, wo es sie gibt, sonst das Gelände der Region */
async function ortLaden(f: Feld, region: Bestand): Promise<Gelaende> {
  const e0 = f.e - f.seite / 2, n1 = f.n + f.seite / 2
  const m = 10, breite = f.seite / m + 1
  const [fein, nah, details] = await Promise.all([feinLaden(e0, f.n - f.seite / 2, e0 + f.seite, n1).catch(() => null),
                                                  nahbildLaden(e0, f.n - f.seite / 2, e0 + f.seite, n1).catch(() => null),
                                                  schweiz3dLaden(e0, f.n - f.seite / 2, e0 + f.seite, n1).catch(() => null)])
  const h = new Float32Array(breite * breite)
  let feine = 0
  for (let j = 0; j < breite; j++) {
    for (let i = 0; i < breite; i++) {
      const e = e0 + i * m, n = n1 - j * m
      // zuerst die Details der ganzen Schweiz, dann das feine Gelände entlang der Bahnlinien
      const z = (details?.fein.km.size ? feinHoehe(details.fein, e, n) : null) ?? (fein ? feinHoehe(fein, e, n) : null)
      if (z !== null) feine++
      h[j * breite + i] = z ?? bestandHoehe(region, e, n)
    }
  }
  // das Bild: das Luftbild der Region darunter, das Nahbild darüber; 2048 Bildpunkte auf 4 km sind etwa 2 m, feiner als die
  // Daten (2,5 m); vorher 4096, viermal so viel Speicher der Grafik ohne schärferes Bild (Michael, 2026-10-22: Brille stand)
  const c = document.createElement('canvas')
  c.width = c.height = 2048
  const g = c.getContext('2d')!
  const s = c.width / f.seite
  unterZeichnen(g, region, e0, n1, s)
  for (const k of nah?.kacheln ?? []) g.drawImage(k.bild, (k.ke * 1000 - e0) * s, (n1 - (k.kn + 1) * 1000) * s, 1000 * s, 1000 * s)
  for (const k of details?.bilder ?? []) g.drawImage(k.bild, (k.ke * 1000 - e0) * s, (n1 - (k.kn + 1) * 1000) * s, 1000 * s, 1000 * s)
  const anteil = feine / h.length
  const ganz = !!details?.fein.km.size
  const rq = region.teile.values().next().value!.quellen
  return untergrundSetzen({
    raster: { ost: e0, nord: n1, m, breite, hoehe: breite }, h, bild: c, rahmen: { e0, n1, b: f.seite, h: f.seite },
    quellen: [ganz ? tr('{q}, Aufnahmen {jahre}', { q: tr(details!.quelle_hoehe), jahre: details!.fein.jahre.join(', ') })
                : anteil > 0 ? tr('swissALTI3D (swisstopo), auf 10 m gemittelt, nur bis 500 m neben den Bahnlinien') : rq[0],
              details?.bilder.length ? tr('{q}, Aufnahmen {jahre}', { q: tr(details.quelle_bild), jahre: details.bildJahre.join(', ') })
                : nah ? tr('SWISSIMAGE (swisstopo), auf 2,5 m, nur bis 500 m neben den Bahnlinien, sonst auf 10 m') : rq[1]],
    hinweis: anteil < 0.98 ? (anteil === 0 ? tr('Hier gibt es noch keine feineren Daten: Gelände auf 50 m, Luftbild auf 10 m wie in der Region.')
      : ganz ? tr('Am Rand fehlen feinere Daten, dort wie in der Region.') : tr('Feiner nur bis 500 m neben den Bahnlinien, weiter weg wie in der Region.')) : undefined,
  })
}

/** Nah: 1 km im 5-m-Raster; wo es die scharfe Umgebung gibt (bis 200 m neben den Bahnlinien), Gelände auf 2 m und Luftbild auf
 *  25 cm, sonst das Gelände und Bild des Felds darüber */
/** Höhe aus Kilometerkacheln mit je_km × je_km Feldern (Zeilen von Norden, Feldmitten), zwischen ihnen linear, oder null */
function kmHoehe(km: Map<string, Float32Array>, je_km: number, e: number, n: number): number | null {
  const z = 1000 / je_km
  const feld = (I: number, J: number) => {
    const ke = Math.floor(I / je_km), kn = Math.floor(J / je_km)
    const a = km.get(`${ke}_${kn}`)
    return a ? a[(je_km - 1 - (J - kn * je_km)) * je_km + I - ke * je_km] : null
  }
  const x = e / z - 0.5, y = n / z - 0.5, I = Math.floor(x), J = Math.floor(y), fx = x - I, fy = y - J
  const a = feld(I, J), b = feld(I + 1, J), c = feld(I, J + 1), d = feld(I + 1, J + 1)
  if (a === null || b === null || c === null || d === null) return null
  return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy
}

async function nahLaden(f: Feld, ort: Bestand): Promise<Gelaende> {
  const e0 = f.e - f.seite / 2, n0 = f.n - f.seite / 2, n1 = f.n + f.seite / 2
  const m = 5, breite = f.seite / m + 1
  // die scharfe Umgebung entlang der Bahnlinien, und für die ganze Schweiz Bild auf 50 cm und Gelände auf 5 m (schweiz3dfein)
  const [scharf, fein] = await Promise.all([scharfLaden(e0, n0, e0 + f.seite, n1).catch(() => null),
                                            schweiz3dLaden(e0, n0, e0 + f.seite, n1, 0, false, 'schweiz3dfein').catch(() => null)])
  const h = new Float32Array(breite * breite)
  let scharfe = 0, feine = 0
  for (let j = 0; j < breite; j++) {
    for (let i = 0; i < breite; i++) {
      const e = e0 + i * m, n = n1 - j * m
      const z = scharf ? scharfHoehe(scharf, e, n) : null
      const zf = z === null && fein?.fein.km.size ? kmHoehe(fein.fein.km, fein.je_km, e, n) : null
      if (z !== null) scharfe++
      else if (zf !== null) feine++
      h[j * breite + i] = z ?? zf ?? bestandHoehe(ort, e, n)
    }
  }
  // in der Brille 2048 Bildpunkte (50 cm wie die Daten der ganzen Schweiz, das scharfe Bild auf 25 cm nur halb so scharf):
  // die Grafik der Brille ist die eines Handys und zeichnet jedes Bild zweimal
  const c = document.createElement('canvas')
  c.width = c.height = inDerBrille || knapp() ? 2048 : 4096
  const g = c.getContext('2d')!
  const s = c.width / f.seite, k = SCHARF_KACHEL_M
  unterZeichnen(g, ort, e0, n1, s)
  for (const b of fein?.bilder ?? []) g.drawImage(b.bild, (b.ke * 1000 - e0) * s, (n1 - (b.kn + 1) * 1000) * s, 1000 * s, 1000 * s)
  const namen = [...(scharf?.kacheln.keys() ?? [])]
  // weiter als 200 m von den Bahnlinien ist das scharfe Bild weiss: dort durchsichtig, sonst deckt es das Bild darunter zu
  // (Michael, 2026-10-19, Brienz: weisse Streifen)
  const bilder = await Promise.all(namen.map((n) => scharfBild(n).then((b) => ohneLeeres(b, 3)).catch(() => null)))
  namen.forEach((n, i) => {
    const b = bilder[i]
    if (!b) return
    const [qe, qn] = n.split('_').map(Number)
    g.drawImage(b, (qe * k - e0) * s, (n1 - (qn + 1) * k) * s, k * s, k * s)
  })
  const anteil = scharfe / h.length, anteilFein = (scharfe + feine) / h.length
  const feinBild = !!fein?.bilder.length
  const oq = ort.teile.values().next().value!.quellen
  return untergrundSetzen({
    raster: { ost: e0, nord: n1, m, breite, hoehe: breite }, h, bild: c, rahmen: { e0, n1, b: f.seite, h: f.seite },
    quellen: [[anteil > 0 && tr('swissALTI3D (swisstopo), 2 m, bis 200 m neben den Bahnlinien'), feine > 0 && tr(fein!.quelle_hoehe),
               anteilFein < 1 && oq[0]].filter(Boolean).join(tr('; sonst ')),
              [bilder.some(Boolean) && tr('SWISSIMAGE (swisstopo) auf 25 cm, bis 200 m neben den Bahnlinien'),
               feinBild && tr('{q}, Aufnahmen {jahre}', { q: tr(fein!.quelle_bild), jahre: fein!.bildJahre.join(', ') }), !feinBild && oq[1]].filter(Boolean).join(tr('; sonst '))],
    hinweis: anteilFein === 0 && !feinBild
      ? tr('Schärfer als im Feld darüber gibt es hier noch nichts: Gelände auf 10 m, Luftbild auf 2,5 m. Schärfere Daten gibt es bisher nur nahe an den Bahnlinien.')
      : anteilFein < 0.98 ? tr('Am Rand fehlen schärfere Daten, dort wie im Feld darüber.') : undefined,
  })
}

function hoeheIm(gl: Gelaende, e: number, n: number) {
  const { ost, nord, m, breite, hoehe } = gl.raster
  const x = Math.max(0, Math.min(breite - 1.001, (e - ost) / m - 0.5)), y = Math.max(0, Math.min(hoehe - 1.001, (nord - n) / m - 0.5))
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j
  const z = (a: number, b: number) => gl.h[b * breite + a]
  const boden = z(i, j) * (1 - fx) * (1 - fy) + z(i + 1, j) * fx * (1 - fy) + z(i, j + 1) * (1 - fx) * fy + z(i + 1, j + 1) * fx * fy
  // über einem See zählt seine Oberfläche (Masten, Windhosen, Wanderwege stehen auf dem Wasser, nicht auf dem Grund)
  const w = gl.wasser?.[Math.round(y) * breite + Math.round(x)]
  return w !== undefined && !Number.isNaN(w) ? Math.max(boden, w) : boden
}

/** Seegrund und Fels zu einem Gelände */
async function untergrundSetzen(g: Gelaende): Promise<Gelaende> {
  const mitSee = await seegrundSetzen(g)
  const { ost, nord, m, breite, hoehe } = mitSee.raster
  const f = await felsLaden(ost, nord - hoehe * m, ost + breite * m, nord).catch(() => null)
  if (!f) return mitSee
  const fels = new Float32Array(breite * hoehe).fill(NaN)
  // nur die Ränder: dort liegen die Wände
  for (let j = 0; j < hoehe; j++) {
    for (let i = 0; i < breite; i++) {
      if (j !== 0 && j !== hoehe - 1 && i !== 0 && i !== breite - 1) continue
      const z = f.bei(ost + (i + 0.5) * m, nord - (j + 0.5) * m)
      if (z !== null) fels[j * breite + i] = z
    }
  }
  return { ...mitSee, fels }
}

/** Seegrund (swissBATHY3D, src/gelaende.ts) auf ein Gelände: wo es den Spiegel eines Sees zeigt (höchstens 1,5 m darüber) und der
 *  Grund gemessen ist, sinkt es auf den Grund, und darüber steht das Wasser (Michael, 2026-10-25: «die Seetiefe») */
const SEEGRUND_M = 25
/** so viel darf ein Feld über der Wasserfläche liegen und noch als See gelten (Rauschen im Geländemodell; gewählt) */
const SEE_FLACH_M = 0.1
async function seegrundSetzen(g: Gelaende): Promise<Gelaende> {
  const { ost, nord, m, breite, hoehe } = g.raster
  const sg = await seegrundLaden(ost, nord - hoehe * m, ost + breite * m, nord).catch(() => null)
  if (!sg) return g
  const wasser = new Float32Array(breite * hoehe).fill(NaN), seegrund = new Float32Array(breite * hoehe).fill(NaN)
  let da = false
  // erst die Felder, die See sein könnten, je See (nach seiner Nummer in der Quelle; Bieler-, Neuenburger- und Murtensee haben denselben Spiegel)
  const kandidaten = new Map<number, Array<{ q: number; z: number; grund: number }>>()
  for (let j = 0; j < hoehe; j++) {
    for (let i = 0; i < breite; i++) {
      const q = j * breite + i, z = g.h[q]
      if (z === KEINE_HOEHE) continue
      const e = ost + (i + 0.5) * m, n = nord - (j + 0.5) * m
      const s = sg.bei(e, n)
      if (!s || z > s.spiegel + 1.5) continue
      let grund = s.grund
      // ein grobes Feld (Schweiz, 500 m) bekommt das Mittel des Grunds darin, wenn mindestens die Hälfte gemessen ist
      if (m > SEEGRUND_M * 2) {
        const k = Math.min(20, Math.round(m / SEEGRUND_M))
        let summe = 0, zahl = 0
        for (let b = 0; b < k; b++) {
          for (let a = 0; a < k; a++) {
            const t = sg.bei(e - m / 2 + (a + 0.5) * m / k, n - m / 2 + (b + 0.5) * m / k)
            if (t && t.see === s.see) { summe += t.grund; zahl++ }
          }
        }
        if (zahl < k * k / 2) continue
        grund = summe / zahl
      }
      const liste = kandidaten.get(s.see) ?? []
      liste.push({ q, z, grund }); kandidaten.set(s.see, liste)
    }
  }
  // je See gilt als Wasser nur, was nicht höher liegt als der Median des Geländemodells über ihm (das Modell zeigt Seen flach), alles
  // darüber bleibt Land (Michael, 2026-10-25, Erlach: vorher galt Land bis 1,5 m über dem Spiegel als See und überschwemmte flache Ufer);
  // so für jeden See mit gemessenem Grund (Michael, 2026-10-25: «gilt für alle Seen, die du identifizieren kannst»)
  for (const liste of kandidaten.values()) {
    const zs = liste.map((k) => k.z).sort((a, b) => a - b)
    const flaeche = zs[Math.floor(zs.length / 2)]
    for (const { q, z, grund } of liste) {
      if (z > flaeche + SEE_FLACH_M) continue
      // die Oberfläche bleibt das Gelände mit dem Luftbild, wie vor dem Seegrund (Michael, 2026-10-25: «Es ist keine generische
      // Farbfläche, sondern das Bild der Landkarten, das ich haben möchte»); der Grund zeigt sich nur im Schnitt der Wände
      wasser[q] = z; seegrund[q] = Math.min(z, grund); da = true
    }
  }
  if (da) uferAnlegen(seegrund, wasser, breite, hoehe, m)
  return da ? { ...g, wasser, seegrund, seen: sg.seen } : g
}

/** Der Grund liegt auf 25 m gemittelt vor; am Ufer fiele er sonst senkrecht auf die Tiefe des ersten Felds (Michael, 2026-10-25: «Was gar
 *  nicht gut wäre, ist, wenn es beim Ufer einfach senkrecht hinuntergeht»). Darum steigt er zum Ufer hin an: bis UFER_M vom nächsten Feld
 *  ohne Wasser von der Tiefe laut Quelle gleichmässig bis auf den Spiegel. Eine Annäherung, die Form des Ufers dazwischen steht nicht in
 *  unseren Daten (swissBATHY3D hätte sie auf 1 m) */
const UFER_M = 40
function uferAnlegen(h: Float32Array, wasser: Float32Array, breite: number, hoehe: number, m: number) {
  const R = Math.max(UFER_M, 1.5 * m)
  // Abstand zum nächsten Feld ohne Wasser (Fasen-Abstand in zwei Durchgängen), in Metern
  const d = new Float32Array(breite * hoehe)
  for (let q = 0; q < d.length; q++) d[q] = Number.isNaN(wasser[q]) ? 0 : Infinity
  const diag = m * Math.SQRT2
  const nimm = (q: number, r: number, w: number) => { if (d[r] + w < d[q]) d[q] = d[r] + w }
  for (let j = 0; j < hoehe; j++) {
    for (let i = 0; i < breite; i++) {
      const q = j * breite + i
      if (!d[q]) continue
      if (i > 0) nimm(q, q - 1, m)
      if (j > 0) { nimm(q, q - breite, m); if (i > 0) nimm(q, q - breite - 1, diag); if (i < breite - 1) nimm(q, q - breite + 1, diag) }
    }
  }
  for (let j = hoehe - 1; j >= 0; j--) {
    for (let i = breite - 1; i >= 0; i--) {
      const q = j * breite + i
      if (!d[q]) continue
      if (i < breite - 1) nimm(q, q + 1, m)
      if (j < hoehe - 1) { nimm(q, q + breite, m); if (i < breite - 1) nimm(q, q + breite + 1, diag); if (i > 0) nimm(q, q + breite - 1, diag) }
    }
  }
  for (let q = 0; q < d.length; q++) {
    // am Rand des Modells ohne Ufer in der Nähe bleibt die Tiefe (d ist dort Infinity oder gross)
    if (Number.isNaN(wasser[q]) || d[q] >= R) continue
    const t = d[q] / R
    h[q] = wasser[q] - (wasser[q] - h[q]) * t
  }
}

/* ---------- Orte suchen ---------- */

/** klein, ohne Akzente und Satzzeichen, damit «zurich» Zürich und «st gallen» St. Gallen findet */
function suchform(t: string) {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.\-'’()/]/g, ' ').replace(/\s+/g, ' ').trim()
}
const SUCHE_TREFFER = 8, SUCHE_PRUEFEN = 40

/** Suche in den Ortschaften und Weilern (data/schweiz3d/orte.json), den Gipfeln und Hügeln (data/schweiz3d/gipfel.json, beide aus
 *  swissTLMRegio, die Gipfel erst beim ersten Tippen geladen) und den Seen mit Namen (data/seen.json; Michael, 2026-10-23: «Gipfel
 *  und Seen auch»): zuerst die, deren Name so beginnt, dann die, in deren Name es vorkommt, je nach Rang; Orte mit dem Kanton laut
 *  Kantonsfläche (BFS), Gipfel mit der Höhe. Der Rang der Gipfel und Seen neben dem der Orte (0 bis 6) ist gewählt, nicht aus einer Quelle */
/** Seen wie eine grössere Ortschaft, Gipfel nach ihrer Objektart (3 HGipfel … 0 Hügel) zwischen 1,5 und 3 */
const SUCHE_RANG = { see: 3, gipfelAb: 1.5, gipfelJe: 0.5 }
interface Eintrag { name: string; e: number; n: number; rang: number; art: 'ort' | 'gipfel' | 'see'; hoehe?: number | null }
/** Suche von swisstopo für Adressen: ab so vielen Zeichen, so lange nach dem letzten Tippen, höchstens so viele (gewählt) */
const ADRESSE_URL = 'https://api3.geo.admin.ch/rest/services/api/SearchServer', ADRESSE_AB = 3, ADRESSE_WARTE_MS = 400, ADRESSE_HOECHSTENS = 5
/**
 * Datum und Uhrzeit der Szene frei auf dem Bild, am Desktop rechts der Suche, auf Handy und Tablet darunter (Michael, 2026-11-16: «das aktuelle Datum und
 * die Uhrzeit (direkt freigestellt auf dem Bild. Je nach Helligkeit muss die Schrift hell oder umgekehrt dunkel sein»): nachts (wenn in den Fenstern Licht
 * brennt, fensterNacht) weiss mit dunklem Schein, sonst dunkel mit hellem Schein; jede Sekunde neu, die Zeit nach Schweizer Zeit
 */
const uhrFmt = () => new Intl.DateTimeFormat(zahlOrt(), { timeZone: 'Europe/Zurich', weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
function SzenenUhr({ versatzMs, offen, umschalten }: { versatzMs: number; offen: boolean; umschalten: () => void }) {
  const [, neu] = useState(0)
  useEffect(() => { const t = setInterval(() => neu((x) => x + 1), 1000); return () => clearInterval(t) }, [])
  const nacht = fensterNacht.value > 0.5
  const teile = uhrFmt().formatToParts(Date.now() + versatzMs)
  const t = (art: string) => teile.find((x) => x.type === art)?.value ?? ''
  // in Schrift, Grösse und Einzug wie der Text im Suchfeld (text-sm, 1 px Rand und 10 px Innenabstand); ein Tipp öffnet die Zeitreise (Michael, 2026-11-18:
  // «Datum und Uhrzeit in der gleichen Schriftart und Grösse und Einzug wie der Text im Suchfeld … daraf klicken tippen können und dort dann die Zeitreise
  // machen können»)
  return (
    <button type="button" onClick={umschalten} aria-expanded={offen} aria-label={tr('Datum und Uhrzeit der Szene, Zeitreise')}
            className={'whitespace-nowrap py-0.5 pl-[11px] pr-1 text-left text-sm leading-tight tabular-nums ' + (nacht ? 'text-white' : 'text-sbb-black')}
            style={{ textShadow: nacht ? '0 0 3px rgba(0,0,0,0.9), 0 0 6px rgba(0,0,0,0.6)' : '0 0 3px rgba(255,255,255,0.95), 0 0 6px rgba(255,255,255,0.7)' }}>
      {t('weekday')} {t('day')}{sprache() === 'en' ? '/' : '.'}{t('month')}{sprache() === 'en' ? '/' : '.'}{t('year')} · {t('hour')}:{t('minute')} <span aria-hidden className="text-[10px]">{offen ? '▴' : '▾'}</span>
    </button>
  )
}

function OrtSuche({ zusatz, waehlen }: { zusatz: Zusatz; waehlen: (e: number, n: number, name: string) => void }) {
  const [text, setText] = useState('')
  const [offen, setOffen] = useState(false)
  const [gipfel, setGipfel] = useState<Array<[string, number, number, number | null, number]>>([])
  const gipfelGeholt = useRef(false)
  const gipfelHolen = () => {
    if (gipfelGeholt.current) return
    gipfelGeholt.current = true
    holen<{ gipfel: typeof gipfel }>('data/schweiz3d/gipfel.json').then((d) => setGipfel(d.gipfel)).catch(() => { gipfelGeholt.current = false })
  }
  const eintraege = useMemo(() => {
    const l: Eintrag[] = zusatz.ortschaften.map(([name, e, n, rang]) => ({ name, e, n, rang, art: 'ort' }))
    for (const [name, e, n, hoehe, rang] of gipfel) l.push({ name, e, n, rang: SUCHE_RANG.gipfelAb + rang * SUCHE_RANG.gipfelJe, art: 'gipfel', hoehe })
    // ein See kann aus mehreren Flächen mit demselben Namen bestehen: nur einmal
    const seen = new Set<string>()
    for (const x of zusatz.seen.seen) {
      if (!x.name || !x.namenspunkt || seen.has(x.name)) continue
      seen.add(x.name)
      const [e, n] = lv95(x.namenspunkt[0], x.namenspunkt[1])
      l.push({ name: x.name, e, n, rang: SUCHE_RANG.see, art: 'see' })
    }
    return l
  }, [zusatz, gipfel])
  const formen = useMemo(() => eintraege.map((x) => suchform(x.name)), [eintraege])
  const treffer = useMemo(() => {
    const q = suchform(text)
    if (q.length < 2) return []
    const vorne: number[] = [], drin: number[] = []
    formen.forEach((f, i) => { if (f.startsWith(q)) vorne.push(i); else if (f.includes(' ' + q)) drin.push(i) })
    const o = eintraege
    const ordnen = (a: number, b: number) => o[b].rang - o[a].rang || formen[a].length - formen[b].length || o[a].name.localeCompare(o[b].name, 'de-CH')
    // von den besten SUCHE_PRUEFEN Orten der Kanton: was in der Schweiz liegt, kommt vor das Ausland; Gipfel und Seen ohne, ein Gipfel
    // auf der Grenze (Matterhorn) liegt in der vereinfachten Kantonsfläche oft knapp ausserhalb
    const liste = [...vorne.sort(ordnen), ...drin.sort(ordnen)].slice(0, SUCHE_PRUEFEN).map((i) => {
      const x = o[i]
      const [la, lo] = wgs(x.e, x.n)
      const kanton = [...zusatz.pool.kantone.keys()].find((k) => imGebiet(zusatz.pool, k, la, lo))
      const art = x.art === 'see' ? tr('See') : x.art === 'gipfel' ? (x.rang === SUCHE_RANG.gipfelAb ? tr('Hügel') : sprache() === 'en' ? 'Peak' : 'Gipfel') : null
      const wo = art ? `${art}${x.hoehe != null ? ` ${x.hoehe.toLocaleString(zahlOrt())} m` : ''}` : kanton ?? tr('Ausland')
      return { name: x.name, e: x.e, n: x.n, wo, schweiz: !!kanton || x.art !== 'ort' }
    })
    return [...liste.filter((t) => t.schweiz), ...liste.filter((t) => !t.schweiz)].slice(0, SUCHE_TREFFER)
  }, [text, formen, eintraege, zusatz])
  // Adressen über die Suche von swisstopo (Michael, 2026-11-08: «Beim Virtuell soll man neben Ort auch eine Adresse suchen können»): erst ab
  // ADRESSE_AB Zeichen und ADRESSE_WARTE_MS nach dem letzten Tippen; das Eingetippte geht dabei an swisstopo (so unter Datenschutz)
  const [adressen, setAdressen] = useState<Array<{ name: string; e: number; n: number; wo: string }>>([])
  useEffect(() => {
    const q = text.trim()
    if (q.length < ADRESSE_AB || !offen) { setAdressen([]); return }
    let weg = false
    const t = setTimeout(() => {
      fetch(`${ADRESSE_URL}?type=locations&origins=address&sr=2056&limit=${ADRESSE_HOECHSTENS}&searchText=${encodeURIComponent(q)}`)
        .then((a) => (a.ok ? a.json() : null))
        .then((d: { results?: Array<{ attrs?: { label?: string; x?: number; y?: number } }> } | null) => {
          if (weg) return
          setAdressen((d?.results ?? []).flatMap(({ attrs: a }) => a?.label && a.x && a.y
            // in LV95 nennt die Suche Nord als x und Ost als y
            ? [{ name: a.label.replace(/\s*<b>/, ', ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(), e: a.y, n: a.x, wo: tr('Adresse') }] : []))
        })
        .catch(() => { if (!weg) setAdressen([]) })
    }, ADRESSE_WARTE_MS)
    return () => { weg = true; clearTimeout(t) }
  }, [text, offen])
  const alle = [...treffer, ...adressen]
  const nehmen = (t: { name: string; e: number; n: number }) => { waehlen(t.e, t.n, t.name); setText(t.name); setOffen(false) }
  return (
    <div className="relative w-44 min-w-0 max-w-[calc(100vw-8.5rem)] shrink">
      <input type="search" value={text} placeholder={tr('Ort, Adresse, Gipfel')} aria-label={tr('Ort, Adresse, Gipfel oder See suchen')} autoComplete="off" enterKeyHint="search"
             onChange={(e) => { setText(e.target.value); setOffen(true); gipfelHolen() }} onFocus={() => { setOffen(true); gipfelHolen() }}
             onKeyDown={(e) => { if (e.key === 'Enter' && alle[0]) { nehmen(alle[0]); e.currentTarget.blur() } else if (e.key === 'Escape') setOffen(false) }}
             className="w-full rounded-lg border border-sbb-cloud bg-white/90 px-2.5 py-1 text-sm dark:border-sbb-iron dark:bg-sbb-midnight/90" />
      {offen && suchform(text).length >= 2 && (
        <ul className="absolute left-0 top-full z-10 mt-1 w-max min-w-full max-w-[80vw] max-h-72 overflow-auto rounded-lg bg-white/95 text-sm shadow-lg dark:bg-sbb-charcoal/95">
          {alle.length ? alle.map((t) => (
            <li key={`${t.name}_${t.e}_${t.n}`}>
              <button type="button" onClick={() => nehmen(t)} className="w-full px-2.5 py-1.5 text-left hover:bg-sbb-milk dark:hover:bg-sbb-iron">
                <span className="font-medium">{t.name}</span> <span className="text-xs text-sbb-metal dark:text-sbb-storm">{t.wo}</span>
              </button>
            </li>
          )) : <li className="px-2.5 py-1.5 text-sbb-metal dark:text-sbb-storm">{tr('Nichts mit diesem Namen')}</li>}
          {adressen.length > 0 && <li className="px-2.5 py-1 text-[11px] text-sbb-metal dark:text-sbb-storm">{tr('Adressen: Suche von swisstopo')}</li>}
        </ul>
      )}
    </div>
  )
}

/** der Kasten um das gewählte Feld: einmal für alle Stufen (nie weggeräumt, damit die Grafik ihre Programme behält) */
const kastenStoffe = Object.assign(() => (kastenStoffe.stoffe ??= {
  kastenMaterial: new THREE.MeshBasicMaterial({ color: KARMIN, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }),
  kantenMaterial: new THREE.LineBasicMaterial({ color: KARMIN }),
}), { stoffe: undefined as undefined | { kastenMaterial: THREE.MeshBasicMaterial; kantenMaterial: THREE.LineBasicMaterial }, uebersetzt: false })

/* ---------- was im Feld liegt ---------- */

function imFeld(f: Feld, la: number, lo: number) {
  const [e, n] = lv95(la, lo)
  return Math.abs(e - f.e) <= f.seite / 2 && Math.abs(n - f.n) <= f.seite / 2
}

/** die unterste Grenze der Einwohnerklassen der Landeskarte 1:1 Million (1 = 2'000 bis 9'999 … 5 = über 1 Million) */
const KLASSE_AB = [0, 2_000, 10_000, 50_000, 100_000, 1_000_000]
const ortGroesse = (o: Zusatz['orte'][number]) => o.einwohner_gemeinde ?? KLASSE_AB[o.klasse] ?? 0
function feldInhalt(f: Feld, z: Zusatz | null) {
  if (!z) return null
  // der grösste nach der Einwohnerzahl seiner Gemeinde (swissBOUNDARIES3D; Michael, 2026-10-29: «bei der Region immer die am grössten
  // von der Einwohnerzahl Stadt in diesem Ausschnitt»), wo es sie nicht gibt (Ausland, Ort in einer Gemeinde anderen Namens), nach
  // der untersten Grenze seiner Einwohnerklasse auf der Landeskarte
  const orte = z.orte.filter((o) => imFeld(f, o.lage[0], o.lage[1]))
    .sort((a, b) => ortGroesse(b) - ortGroesse(a) || b.klasse - a.klasse).slice(0, 3).map((o) => o.name)
  const gipfel = z.sw.gipfel.filter((g) => g.hoehe_m !== null && imFeld(f, g.lage[0], g.lage[1]))
    .sort((a, b) => b.hoehe_m! - a.hoehe_m!)[0] ?? null
  const seen = z.seen.seen.filter((s) => s.name && s.namenspunkt && imFeld(f, s.namenspunkt[0], s.namenspunkt[1])).map((s) => s.name!).slice(0, 3)
  const [la, lo] = wgs(f.e, f.n)
  const kanton = [...z.pool.kantone.keys()].find((k) => imGebiet(z.pool, k, la, lo)) ?? null
  return { orte, gipfel, seen, kanton }
}


/* ---------- die Seite ---------- */

/** die Stufe darüber, aus der ein Feld dieser Stufe sein Gelände ergänzt */
const DARUEBER: Record<Exclude<Stufe, 'schweiz'>, Stufe> = { gross: 'schweiz', mittel: 'gross', region: 'mittel', ort: 'region', nah: 'ort' }
/** die Stufe darunter, in die man aus einer Stufe eintaucht */
const DARUNTER: Record<Exclude<Stufe, 'nah'>, Exclude<Stufe, 'schweiz'>> = { schweiz: 'gross', gross: 'mittel', mittel: 'region', region: 'ort', ort: 'nah' }
/** die Stufen nach s, die nicht mehr gelten, wenn s neu geladen ist */
const danach = (s: Stufe) => Object.fromEntries(STUFEN.slice(STUFEN.indexOf(s) + 1).map((x) => [x, null]))
async function stufeLaden(s: Exclude<Stufe, 'schweiz'>, f: Feld, unter: Bestand | null) {
  // 128 km auf 200 m (jeder vierte Punkt), 64 km auf 100 m, beide etwa 640 Punkte je Seite (gewählt)
  if (s === 'gross') return grossLaden(f, 4)
  if (s === 'mittel') return grossLaden(f, 2)
  if (s === 'region') return regionLaden(f)
  const u = await unterFuer(f, unter)
  return s === 'ort' ? ortLaden(f, u) : nahLaden(f, u)
}
/** welche Knöpfe an den Wänden gehen: Plus immer (Michael, 2026-10-24: «Plus soll es immer geben. Es löst dann einfach
 *  entsprechend auf der anderen Seite Kacheln wieder auf»), wachsen: ob das Modell dort grösser werden darf (bis JE_RICHTUNG und
 *  hoechstens()), sonst fällt die Reihe gegenüber weg; Minus, solange mehr als ein Stück da ist */
export interface Knoepfe { plus: Record<Seite, boolean>; wachsen: Record<Seite, boolean>; minus: Record<Seite, boolean> }

/** 2026-11-19 als 19.11.2026 */
const datumKurz = (d: string) => { const [j, m, t] = d.split('-').map(Number); return sprache() === 'en' ? `${t}/${m}/${j}` : `${t}.${m}.${j}` }

/** welcher Schritt der Virtuellen Schweiz laut Adresse */
/** eine gemerkte Ansicht (Michael, 2026-11-12: «User sollen individuelle Perspektiven und deren Einstellung der Knöpfe als Favoriten abspeichern
 *  können», «Ja bitte bauen, mit Link teilen»): Stufe, das Feld der Stufe (Mitte in LV95), Kamera und Ziel (LV95 und m ü. M., ohne in der Brille),
 *  die Schalter, die Zeit (null: jetzt, sonst ms seit 1970) und der Ton; nur auf dem Gerät (localStorage) oder als Link */
interface GemerkteAnsicht {
  name: string; stufe: Stufe; feld: [number, number] | null; kopf: Punkt | null; blick: Punkt | null
  schalter: Record<string, boolean>; zeit: number | null; stumm: boolean
}
const ANSICHT_SCHALTER = ['orte', 'gebaeude', 'baeume', 'zuege', 'schiffe', 'autos', 'menschen', 'wandern', 'hoehen', 'gipfel', 'wolken', 'wind', 'sonne'] as const
const ANSICHTEN_SCHLUESSEL = 'taktland-ansichten'
const STUFE_NAME: Record<Stufe, string> = { schweiz: 'Schweiz', gross: '128 km', mittel: '64 km', region: '16 km', ort: '4 km', nah: '1 km' }
/** so viele Ansichten bleiben gemerkt, gewählt */
const ANSICHTEN_HOECHSTENS = 30
/** die Ansicht kurz für die Adresse: JSON einer Liste, als base64url */
function ansichtCode(a: GemerkteAnsicht): string {
  const bits = ANSICHT_SCHALTER.reduce((x, k, i) => x | (a.schalter[k] ? 1 << i : 0), 0)
  const r = (q: Punkt | null) => q ? q.map((v) => Math.round(v)) : 0
  const liste = [1, a.name, STUFEN.indexOf(a.stufe), a.feld ? a.feld.map((v) => Math.round(v)) : 0, r(a.kopf), r(a.blick), bits,
    a.zeit === null ? 0 : Math.round(a.zeit / 60_000), a.stumm ? 1 : 0]
  let t = ''
  for (const z of new TextEncoder().encode(JSON.stringify(liste))) t += String.fromCharCode(z)
  return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function ansichtAusCode(c: string): GemerkteAnsicht | null {
  try {
    const t = atob(c.replace(/-/g, '+').replace(/_/g, '/'))
    const l = JSON.parse(new TextDecoder().decode(Uint8Array.from(t, (z) => z.charCodeAt(0))))
    const punkt = (q: unknown): Punkt | null => Array.isArray(q) && q.length === 3 && q.every(Number.isFinite) ? q as Punkt : null
    if (!Array.isArray(l) || l[0] !== 1 || !STUFEN[l[2]]) return null
    const feld = Array.isArray(l[3]) && l[3].length === 2 && l[3].every(Number.isFinite) ? l[3] as [number, number] : null
    return { name: String(l[1]).slice(0, 80), stufe: STUFEN[l[2]], feld, kopf: punkt(l[4]), blick: punkt(l[5]),
      schalter: Object.fromEntries(ANSICHT_SCHALTER.map((k, i) => [k, !!(Number(l[6]) & (1 << i))])),
      zeit: Number(l[7]) ? Number(l[7]) * 60_000 : null, stumm: l[8] === 1 }
  } catch { return null }
}
/** die Kamera einer geöffneten Ansicht, bis ihr Feld steht (die Ansicht setzt sie dann) */
let ansichtKamera: { stufe: Stufe; feld: [number, number] | null; kopf: Punkt; blick: Punkt } | null = null

/** die Ansicht beim Verlassen, solange die Seite offen ist (Michael, 2026-11-14: «wenn man dann zurück ins Spiel Virtuelle Schweiz geht, wieder
 *  denselben Standort und Ausschnitt und Perspektive sehen wie vorher»): jede Sekunde neu, solange das Modell offen ist, weg mit der Wahl oder der
 *  Anleitung; nicht gespeichert, nach Neuladen beginnt es wie immer */
let zuletzt: GemerkteAnsicht | null = null
/**
 * Stufe wechseln mit den km-Knöpfen, auch hinein (seit 2026-12-08, Michael: «dass man auch über die km-Button ein und auszoomen kann? Wäre praktisch bei
 * einer Kameraverfolgung eines Zuges von 4 zu 1km. Sonst verliert man ihn»): zugJetzt meldet aus der Ansicht der Züge den gewählten oder verfolgten Zug
 * (Lage in LV95, Kamera zu ihm im Raum des Modells), stufenWechsel nimmt ihn in die neue Stufe mit: die Kamera im selben Winkel, der Abstand im
 * Verhältnis der Stufen, und folgt ihm weiter, wenn sie ihm vorher folgte
 */
let zugJetzt: (() => { fahrt: number; versatz: [number, number, number]; e: number; n: number; folgt: boolean } | null) | null = null
let stufenWechsel: { fahrt: number; versatz: [number, number, number]; stufe: Stufe; bis: number; folgt: boolean } | null = null
const STUFE_KM: Record<Stufe, number> = { schweiz: 256, gross: 128, mittel: 64, region: 16, ort: 4, nah: 1 }

/** seit 2026-11-15 immer gleich das Modell, der Einstiegstext darunter (Michael: «Den Einstiegstext unter das 3D Modell. Somit kann alles eine Ebene
 *  weiter nach vorne»); die Wahl zwischen Anleitung und Eintauchen vom 2026-11-08 ist weg, alte Adressen mit ?anleitung oder ?karte zeigen ebenso das Modell */
function ansichtAusAdresse(_eigeneSeite: boolean): 'wahl' | 'anleitung' | 'karte' {
  return 'karte'
}
const EINTAUCHEN_KNOPF = 'inline-block shrink-0 rounded-lg bg-sbb-red px-3 py-1.5 text-base font-bold text-white hover:bg-sbb-red125'
const ANLEITUNG_KNOPF = 'inline-block shrink-0 rounded-lg border border-sbb-cloud bg-white px-3 py-1.5 text-base font-bold hover:border-sbb-black '
  + 'dark:border-sbb-iron dark:bg-sbb-midnight dark:hover:border-sbb-white'

/** eigeneSeite: auf 3dland.ch die ganze Seite, ohne den Weg zurück zu den Spielen von Taktland */
export default function Schweiz3D({ eigeneSeite = false }: { eigeneSeite?: boolean }) {
  // in Taktland zuerst eine Wahl zwischen Anleitung und Eintauchen, erst dann das Modell (Michael, 2026-11-08: «Beim Spiel Virtuell nicht direkt
  // zur 3D Karte, es braucht folgenden Zwischenschritt mit dieser Auswahl: Anleitung, Eintauchen (gleicher Button-Stil wie "Fahren")»);
  // in der Adresse (#/schweiz3d?anleitung, ?karte), damit «Zurück» des Geräts zur Wahl führt; mit einem Ort (lat=…) und auf 3dland.ch gleich das Modell
  const [ansicht, setAnsicht] = useState<'wahl' | 'anleitung' | 'karte'>(() => {
    // zurück aus einem anderen Reiter ohne Ort in der Adresse: die Ansicht von vorher, wie ein Link mit ?ansicht=
    const h = window.location.hash
    if (!eigeneSeite && zuletzt && (h === '#/schweiz3d' || h === '#/3dland'))
      history.replaceState(history.state, '', `${window.location.pathname}${window.location.search}${h}?ansicht=${ansichtCode(zuletzt)}`)
    return ansichtAusAdresse(eigeneSeite)
  })
  useEffect(() => {
    const f = () => setAnsicht(ansichtAusAdresse(eigeneSeite))
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [eigeneSeite])
  useEffect(() => szeneLaden(), [])
  const [stufe, setStufe] = useState<Stufe>('schweiz')
  const [gelaende, setGelaende] = useState<Record<Stufe, Bestand | null>>({ schweiz: null, gross: null, mittel: null, region: null, ort: null, nah: null })
  const [wahl, setWahl] = useState<Feld | null>(null)
  const [laedt, setLaedt] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  const [zusatz, setZusatz] = useState<Zusatz | null>(null)
  // alle Schalter am Anfang aus (Michael, 2026-10-22: «Alles defaultmässig ausgeschaltet»)
  const [scheiben, setScheiben] = useState(false)
  // Gebäude und Bäume immer an, ohne Knöpfe (Michael, 2026-11-13: «Gebäude und Bäume immer einblenden. Knöpfe weg»; vorher je ein Schalter, am Anfang aus);
  // gemerkte Ansichten, Links und «Zu zweit» mit «aus» schalten sie nicht mehr aus
  const gebaeudeAn = true, baeumeAn = true
  const setGebaeudeAn = (_v: boolean | ((x: boolean) => boolean)) => {}, setBaeumeAn = (_v: boolean | ((x: boolean) => boolean)) => {}
  // die Ortschaften ein und aus (Michael, 2026-10-22: «auch ein- und ausklickbar, defaultmässig ausgeschaltet»)
  const [orteAn, setOrteAn] = useState(false)
  // die Gipfel ebenso (Michael, 2026-10-22: «Gipfel defaultmässig auch nicht einblenden»)
  const [gipfelAn, setGipfelAn] = useState(false)
  // Wanderwege am Anfang aus (Michael, 2026-10-21: «defaultmässig ausgeblendet»)
  const [wandern, setWandern] = useState(false)
  // Züge laut Fahrplan, zuerst nur auf 3dland.ch (Michael, 2026-10-26), seit 2026-10-28 auch in Taktland (Michael, 2026-10-28: «Bitte diese Sachen auch für Taktland»)
  const [zuegeAn, setZuegeAn] = useState(false)
  const [schiffeAn, setSchiffeAn] = useState(false)
  // Autos auf Autobahnen und Autostrassen, eigener Knopf, am Anfang aus (Michael, 2026-11-10)
  const [autosAn, setAutosAn] = useState(false)
  const [menschenAn, setMenschenAn] = useState(false)
  // die Wolken mit eigenem Knopf, nicht mehr mit «Wetter» (Michael, 2026-10-29: «Wolken ein separater Knopf machen (weiss)»)
  const [wolkenAn, setWolkenAn] = useState(false)
  // auf Augenhöhe (Michael, 2026-11-10: «12 (Icon mit Männchen) alle Devices»), nur in den Feldern von 4 km und 1 km; ein neues Feld beendet es
  const [stehen, setStehen] = useState(false)
  // Sonne und Schatten (Michael, 2026-10-21): Datum und Uhrzeit in der Schweiz, am Anfang jetzt (Michael, 2026-10-29: «Beim ersten Laden soll immer Jetzt sein»)
  // seit 2026-11-14 immer an, ohne Knopf (Michael: «Das Sonne Icon braucht es nicht. Es soll immer die aktuelle Zeit abgebildet werden. Unten kann man ja noch
  // Zeitreisen»); gemerkte Ansichten, Links und «Zu zweit» schalten sie nicht mehr aus
  const sonnenAn = true
  const setSonnenAn = (_v: boolean | ((x: boolean) => boolean)) => {}
  // die Windhose (Michael, 2026-10-24: «wie die Windverhältnisse sind. Auch mit Prognose für die nächste Woche»), am Anfang aus wie alles
  const [windAn, setWindAn] = useState(false)
  const [, setWindStation] = useState<Station | null>(null)
  const [windMessung, setWindMessung] = useState<Wetter | null>(null)
  // eine gewählte Stunde der Prognose, null die Messung; die Tafel, die sie wählte, ist seit 2026-11-10 weg
  const [windZeigt] = useState<WindStunde | null>(null)
  // die vier Windhosen (Michael, 2026-10-24: «immer vier davon verteilen»), je Viertel des Modells (src/windhosen.ts)
  const [windPl, setWindPl] = useState<WindPlatz[]>([])
  const [, setWindNeu] = useState(0)
  // die Plätze kommen aus dem Bild (Ansicht): nach jeder Bewegung der Kamera vier Stellen des sichtbaren Geländes
  const windAuftrag = useRef(0)
  const windOrte = (punkte: Array<{ e: number; n: number }>) => {
    const auftrag = ++windAuftrag.current
    void windPlaetze(punkte.map((p, i) => ({ ...p, viertel: `${i + 1}.` })), () => setWindNeu((x) => x + 1))
      .then((p) => { if (auftrag === windAuftrag.current) setWindPl(p) }).catch(() => {})
  }
  // Regen und Schnee zur selben Stunde (Michael, 2026-10-24: «Regen auch einblenden mit der gleichen Prognose wie die Windhose»)
  const niederJetzt = windZeigt ? niederAusStunde(windZeigt)
    : windMessung && (windMessung.art === 'regen' || windMessung.art === 'schnee') ? { art: windMessung.art, staerke: windMessung.staerke } : null
  // laut Wettermodell über dem Modell (Niederschlag.ts), sonst die Station
  const [niederBild, setNiederBild] = useState<{ art: 'regen' | 'schnee'; staerke: number } | null | undefined>(undefined)
  const hoerNieder = niederBild !== undefined ? niederBild : niederJetzt
  useEffect(() => () => wetterGeraeuschAus(), [])
  const [tag, setTag] = useState(() => jetztInDerSchweiz().datum)
  const [minuten, setMinuten] = useState(() => jetztInDerSchweiz().minuten)
  // die Zeit der Szene als Abstand zu jetzt: sie läuft mit der Uhr weiter, auch nach einer Zeitreise (Michael, 2026-11-07: «Oben soll man immer die
  // Uhrzeit der aktuell angezeigten Szenerie sehen … Und die Züge sollen entsprechend der gewählten Zeit angezeigt werden»)
  const [versatzMs, setVersatzMs] = useState(0)
  useEffect(() => { szenenZeit.versatzMs = versatzMs; return () => { szenenZeit.versatzMs = 0 } }, [versatzMs])
  // «Jetzt» ist gedrückt, solange die Zeit die jetzige ist; erst eine Verschiebung von Hand löst ihn (Michael, 2026-10-29: «Darum dieser
  // Knopf aktiv gedrückt. Erst eine manuelle Zeitverschiebung deaktiviert ihn»); gedrückt folgt die Zeit der Uhr, je 15 Minuten
  const [jetztAn, setJetztAn] = useState(true)
  // die Zeitreise öffnet sich unter Datum und Uhrzeit oben im Bild; ein Tipp daneben schliesst sie
  const [zeitOffen, setZeitOffen] = useState(false)
  const zeitTafelRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!zeitOffen) return
    const weg = (e: PointerEvent) => { if (!zeitTafelRef.current?.contains(e.target as Node)) setZeitOffen(false) }
    document.addEventListener('pointerdown', weg)
    return () => document.removeEventListener('pointerdown', weg)
  }, [zeitOffen])
  const [tablet] = useState(istTablet)
  const [desktop] = useState(istDesktop)
  // Ton schnell aus und an (Michael, 2026-11-11), beim Verlassen wieder an
  const stumm = useStumm()
  useEffect(() => () => stummSetzen(false), [])
  // am Desktop «XR» nur, wo der Browser eine Brille meldet (Michael, 2026-11-11: «Desktop: XR funktioniert nicht daher Button entfernen. Auf der Brille
  // muss es aber sein»); in der Brille (Quest) meldet er immersive-vr, Handy und Tablet wie bisher
  const [xrDa, setXrDa] = useState(!desktop)
  useEffect(() => {
    if (!desktop) return
    const x = navigator.xr
    if (!x) return
    let weg = false
    void Promise.all([x.isSessionSupported('immersive-vr').catch(() => false), x.isSessionSupported('immersive-ar').catch(() => false)])
      .then(([vr, ar]) => { if (!weg) setXrDa(vr || ar) })
    return () => { weg = true }
  }, [desktop])
  const [umweltHier, setUmweltHier] = useState(false)
  const [umweltGanzDa, setUmweltGanzDa] = useState(false)
  const [meldung, setMeldung] = useState<string | null>(null)
  // der zuletzt gesuchte Ort, Gipfel oder See: sein Feld ist in jeder Stufe gewählt, bis man selbst ein anderes wählt
  const [gesucht, setGesucht] = useState<{ e: number; n: number; name: string } | null>(null)
  // Verlauf eines Tunnels von seiner Seite (LV95), gestrichelt auf dem Gelände (Michael, 2026-11-07: «Die Strecke mit einer gestrichelten Linie anzeigen»)
  const [strich, setStrich] = useState<Array<[number, number]> | null>(null)
  // der eigene Standort per GPS (Michael, 2026-10-24: «auf der Karte jeweils sehen mit GPS, wo ich durchfahre»): nur auf dem
  // Gerät, nie gesendet; der erste wählt das Feld um ihn wie eine Suche, danach wandert nur der Punkt mit
  const [standort, setStandort] = useState<{ e: number; n: number } | null>(null)
  const [gpsAn, setGpsAn] = useState(false)
  const gpsWache = useRef<number | null>(null)
  const stufeJetzt = useRef(stufe)
  stufeJetzt.current = stufe
  function gpsStoppen() {
    if (gpsWache.current !== null) navigator.geolocation.clearWatch(gpsWache.current)
    gpsWache.current = null
    setGpsAn(false); setStandort(null)
  }
  function gpsUmschalten() {
    if (gpsAn) { gpsStoppen(); return }
    if (!('geolocation' in navigator)) { setMeldung(tr('Dieser Browser kann den Standort nicht bestimmen.')); return }
    setGpsAn(true)
    let erster = true
    gpsWache.current = navigator.geolocation.watchPosition((p) => {
      const [e, n] = lv95(p.coords.latitude, p.coords.longitude)
      setStandort({ e, n })
      if (!erster) return
      erster = false
      const s = stufeJetzt.current
      setGesucht({ e, n, name: tr('Dein Standort') })
      if (s !== 'nah') setWahl({ e: Math.round(e / RASTER_M[s]) * RASTER_M[s], n: Math.round(n / RASTER_M[s]) * RASTER_M[s], seite: FELD_M[s] })
    }, (f) => {
      // ohne Freigabe aus; sonst (kein Empfang, zu spät) weiter warten, gemeldet nur, solange es noch keinen Standort gab
      if (f.code === f.PERMISSION_DENIED) {
        setMeldung(tr('Der Standort ist nicht freigegeben. Erlaube ihn in den Einstellungen des Browsers.'))
        gpsStoppen()
      } else if (erster) setMeldung(tr('Der Standort liess sich noch nicht bestimmen. Taktland versucht es weiter.'))
    }, { enableHighAccuracy: true, maximumAge: 5000 })
  }
  useEffect(() => () => { if (gpsWache.current !== null) navigator.geolocation.clearWatch(gpsWache.current) }, [])
  useEffect(() => {
    uebersichtLaden().then((g) => setGelaende((a) => ({ ...a, schweiz: einzeln({ e: 0, n: 0, seite: 0 }, g) }))).catch((e: Error) => setFehler(e.message))
    Promise.all([sehenswertLaden(), seenLaden(), kartengrundLaden(), schweiz11Laden(),
                 holen<{ orte: Zusatz['ortschaften'] }>('data/schweiz3d/orte.json').catch(() => ({ orte: [] }))])
      .then(([sw, seen, k, pool, o]) => setZusatz({ sw, seen, orte: k.orte as Zusatz['orte'], pool, ortschaften: o.orte, fluesse: k.fluesse })).catch(() => {})
  }, [])
  useEffect(() => {
    if (!meldung) return
    const t = setTimeout(() => setMeldung(null), 7000)
    return () => clearTimeout(t)
  }, [meldung])
  const inhalt = useMemo(() => (wahl ? feldInhalt(wahl, zusatz) : null), [wahl, zusatz])
  const aktuell = gelaende[stufe]
  useEffect(() => { setStehen(false) }, [aktuell, stufe])
  // der Wind der nächsten Station mit Windmessung zur Mitte des Modells
  useEffect(() => {
    if (!windAn || !aktuell) return
    const r = [...aktuell.teile.values()].map((t) => t.rahmen)
    const e = r.reduce((a, x) => a + x.e0 + x.b / 2, 0) / r.length, n = r.reduce((a, x) => a + x.n1 - x.h / 2, 0) / r.length
    let weg = false
    void stationenBei(e, n).then(async (liste) => {
      for (const st of liste.slice(0, 3)) {
        const m = await messungVon(st)
        if (weg) return
        if (m?.wind) { setWindStation(st); setWindMessung(m); return }
      }
      if (!weg) { setWindStation(liste[0] ?? null); setWindMessung(null) }
    }).catch(() => {})
    return () => { weg = true }
  }, [windAn, aktuell])
  const anker = aktuell?.teile.get('0_0') ?? null
  // die Seen mit gemessenem Grund in den Stücken der jetzigen Stufe
  const seenHier = [...new Set([...(aktuell?.teile.values() ?? [])].flatMap((t) => t.seen ?? []))]
  // der Sonnenstand über der Mitte des Modells
  const stand = useMemo(() => {
    if (!sonnenAn || !aktuell) return null
    const r = [...aktuell.teile.values()].map((t) => t.rahmen)
    const e = (Math.min(...r.map((x) => x.e0)) + Math.max(...r.map((x) => x.e0 + x.b))) / 2
    const n = (Math.min(...r.map((x) => x.n1 - x.h)) + Math.max(...r.map((x) => x.n1))) / 2
    const [la, lo] = wgs(e, n)
    const zeit = schweizerZeit(tag, minuten)
    return { ...sonnenstand(zeit, la, lo), zeit, la, lo }
  }, [sonnenAn, aktuell, tag, minuten])
  // Licht in den Fenstern der Gebäude, wenn die Sonne unter dem Horizont steht (Annahmen in gebaeudeBild.ts): ganz dunkel ab 6° darunter
  useEffect(() => {
    fensterLicht(stand ? (2 - stand.hoehe) / 8 : 0, lichtAnteil(minuten / 60), stand?.zeit.getTime())
    return () => fensterLicht(0, 0)
  }, [stand, minuten])
  // die Zeit der Windhosen: die Stunde aus der Tafel, sonst mit «Sonne» die gewählte Zeit, sonst jetzt (Michael, 2026-11-01: «wenn man die
  // Zeit nach vorne oder zurückspult, die Windgeschwindigkeiten sich entsprechend nicht verändern. Das müsste aber der Fall sein»)
  const windZeit = windZeigt?.zeit ?? (stand && !jetztAn ? stand.zeit : null)
  useEffect(() => { windFrueher(windPl, windZeit, () => setWindNeu((x) => x + 1)) }, [windPl, windZeit?.getTime()]) // eslint-disable-line react-hooks/exhaustive-deps
  // Regen und Wind zum Hören, solange «Wetter» an ist (Michael, 2026-10-25: «Bei Regen, Regengeräusch. Bei Wind, Windgeräusch»):
  // der Wind der vier Windhosen gemittelt, nur für die Lautstärke, nirgends als Zahl gezeigt
  const windHoeren = (() => {
    const v = windPl.map((p) => windBei(p, windZeit)?.kmh).filter((x): x is number => typeof x === 'number')
    return v.length ? v.reduce((a, x) => a + x, 0) / v.length : null
  })()
  useEffect(() => {
    if (!windAn) { wetterGeraeuschAus(); return }
    wetterGeraeusch(hoerNieder?.art === 'regen' ? hoerNieder.staerke : null, windHoeren)
  }, [windAn, hoerNieder?.art, hoerNieder?.staerke, windHoeren])
  const tagText = useMemo(() => {
    const [j, m, t] = tag.split('-').map(Number)
    return new Date(Date.UTC(j, m - 1, t)).toLocaleDateString(zahlOrt(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  }, [tag])
  const standText = stand ? (stand.hoehe > 0
    ? tr('Sonne {h}° über dem Horizont, im {r}', { h: Math.round(stand.hoehe), r: tr(himmelsrichtung(stand.richtung)) })
    : tr('Die Sonne steht unter dem Horizont')) : null
  const sonnenZeilen = useMemo(() => (stand ? [tr('{tag}, {zeit} Uhr', { tag: tagText, zeit: uhrzeit(minuten) }), standText!] : null), [stand, tagText, minuten, standText])
  // die Uhr der Szene läuft weiter, ob jetzt oder nach einer Zeitreise
  useEffect(() => {
    const nachstellen = () => { const j = jetztInDerSchweiz(new Date(Date.now() + versatzMs)); setTag(j.datum); setMinuten(j.minuten) }
    nachstellen()
    const t = window.setInterval(nachstellen, 5_000)
    return () => window.clearInterval(t)
  }, [versatzMs])
  /** die Szene auf ein Schweizer Datum und eine Minute setzen */
  const zeitSetzen = (datum: string, min: number) => {
    setJetztAn(false); setTag(datum); setMinuten(min)
    setVersatzMs(schweizerZeit(datum, min).getTime() - Date.now())
  }
  const zeitSetzenRef = useRef(zeitSetzen); zeitSetzenRef.current = zeitSetzen
  // welche Tage der Fahrplan der Züge kennt, für den Hinweis bei einer Zeitreise ausserhalb
  const [fahrplanTage, setFahrplanTage] = useState<{ von: string; bis: string } | null>(null)
  useEffect(() => { void zugIndexLaden().then((ix) => { if (ix) setFahrplanTage({ von: ix.von, bis: ix.bis }) }) }, [])
  const tagRef = useRef(tag); tagRef.current = tag
  const zeitSchieben = (art: 'stunde' | 'tag' | 'monat' | 'jetzt', um: number) => {
    if (art === 'jetzt') { const j = jetztInDerSchweiz(); setTag(j.datum); setMinuten(j.minuten); setJetztAn(true); setVersatzMs(0); return }
    const [j, m, t] = tag.split('-').map(Number)
    if (art === 'stunde') {
      const d = new Date(Date.UTC(j, m - 1, t, 0, minuten + um * 60))
      zeitSetzen(d.toISOString().slice(0, 10), d.getUTCHours() * 60 + d.getUTCMinutes())
      return
    }
    // Monate wieder dazu (Michael, 2026-11-07: «Bitte Monate ergänzen»; 2026-10-24 durch Tage ersetzt): am 31. ein Monat weiter ist der letzte Tag
    // des nächsten Monats
    if (art === 'monat') {
      const letzter = new Date(Date.UTC(j, m - 1 + um + 1, 0)).getUTCDate()
      zeitSetzen(new Date(Date.UTC(j, m - 1 + um, Math.min(t, letzter))).toISOString().slice(0, 10), minuten)
      return
    }
    // einen Tag vor oder zurück (Michael, 2026-10-24: «−1 Monat und +1 Monat durch Tage ersetzen»)
    zeitSetzen(new Date(Date.UTC(j, m - 1, t + um)).toISOString().slice(0, 10), minuten)
  }
  // Gebäude und Bäume gibt es vorerst nur in zwei Probeausschnitten
  useEffect(() => {
    setUmweltHier(false)
    if (!aktuell || (stufe !== 'ort' && stufe !== 'nah')) return
    const r = [...aktuell.teile.values()].map((t) => t.rahmen)
    let weg = false
    void probeDa(Math.min(...r.map((x) => x.e0)), Math.min(...r.map((x) => x.n1 - x.h)), Math.max(...r.map((x) => x.e0 + x.b)), Math.max(...r.map((x) => x.n1)))
      .then((da) => { if (!weg) setUmweltHier(da) })
    void umweltGanz().then((ganz) => { if (!weg) setUmweltGanzDa(ganz) })
    return () => { weg = true }
  }, [aktuell, stufe])
  const brille = useRef<(() => Promise<void>) | null>(null)
  const xr = useBrilleMoeglich()
  const [brilleHinweis, setBrilleHinweis] = useState<string | null>(null)
  // Vollbild auch ohne Brille (Michael, 2026-10-22: «Vollbildmodus muss man auch einschalten können»)
  const [voll, setVoll] = useState(false)
  useEchtesVollbild(voll, setVoll)
  // die Symbole der Schalter auf Handy und Tablet ausserhalb des Vollbilds in zwei Spalten (Michael, 2026-11-14)
  const zweiSpalten = !desktop && !voll
  // im Vollbild so viele Symbole je Spalte, wie über der Reihe unten Platz haben, sonst lagen sie quer auf dem Handy über XR und Vollbild
  // (2026-11-15, vor der Bekanntmachung im Browser mit 740 × 360 nachgestellt): oben 56 px für das Kreuz, unten 48 px für die Reihe, je Symbol 40 px
  const [fensterHoch, setFensterHoch] = useState(() => (typeof window === 'undefined' ? 800 : window.innerHeight))
  useEffect(() => {
    if (!voll) return
    const neu = () => setFensterHoch(window.innerHeight)
    neu(); window.addEventListener('resize', neu)
    return () => window.removeEventListener('resize', neu)
  }, [voll])
  const vollZeilen = Math.max(3, Math.floor((fensterHoch / (desktop ? DESKTOP_KNOPF_MASS : 1) - 56 - 48 + 8) / 40))
  const vollSpalten = voll && vollZeilen < SCHALTER_SYMBOLE.length
  const letzterTipp = useRef(0)
  const inBrille = () => {
    if (!xr) { setBrilleHinweis(tr('Auf diesem Gerät ist keine VR-Brille zu finden. Öffne Taktland im Browser einer VR-Brille wie der Meta Quest 3.')); return }
    setBrilleHinweis(null)
    brille.current?.().catch((e: Error) => setBrilleHinweis(tr('Die Brille liess sich nicht starten: {f}', { f: e.message })))
  }
  // was in der Brille über dem Feld steht, dieselben Angaben wie die Karte auf dem Bildschirm
  const info = useMemo(() => (wahl && inhalt ? [
    inhalt.orte.length ? inhalt.orte.join(', ') : inhalt.gipfel?.name ?? tr('Ohne Ort der Landeskarte'),
    ...(inhalt.gipfel ? [`▲ ${inhalt.gipfel.name} ${inhalt.gipfel.hoehe_m!.toLocaleString(zahlOrt())} m`] : []),
    ...(inhalt.seen.length ? [inhalt.seen.join(', ')] : []),
    ...(inhalt.kanton ? [tr('Mitte im Kanton {k}', { k: inhalt.kanton })] : []),
  ] : null), [wahl, inhalt])

  /** das Feld einer Stufe um den gesuchten Ort, in der Stufe 1 km keines mehr (dort wählt man nichts) */
  const feldUmGesucht = (s: Stufe): Feld | null => {
    if (!gesucht || s === 'nah') return null
    const r = RASTER_M[s]
    return { e: Math.round(gesucht.e / r) * r, n: Math.round(gesucht.n / r) * r, seite: FELD_M[s] }
  }
  // von einer Bahnhofseite: gleich im Feld von 1 km um den Ort (Michael, 2026-11-07: «Klickt man auf einen Bahnhof soll man optional die 3D Ansicht
  // sehen können (nähster Ausschnitt aus 3DLand)»); #/3dland?lat=…&lon=…&name=…; alle Stufen darüber werden mitgeladen wie beim Eintauchen, damit
  // man mit der Lupe hinaus kann, und überall gilt das Feld um den Ort wie nach einer Suche
  // die Felder aller Stufen bis ziel um (e, n) laden, wie beim Eintauchen; mitGesucht: das Feld gilt danach in jeder Stufe wie nach einer Suche
  const ketteWeg = useRef<(() => void) | null>(null)
  const ketteLaden = (e: number, n: number, name: string, ziel: Stufe, orteEin: boolean, mitGesucht = true) => {
    ketteWeg.current?.()
    if (ziel === 'schweiz') { setStufe('schweiz'); setWahl(null); return }
    const tief = (s: Stufe) => STUFEN.indexOf(s) <= STUFEN.indexOf(ziel)
    const um = (s: Exclude<Stufe, 'nah'>): Feld => ({ e: Math.round(e / RASTER_M[s]) * RASTER_M[s], n: Math.round(n / RASTER_M[s]) * RASTER_M[s], seite: FELD_M[s] })
    let weg = false
    ketteWeg.current = () => { weg = true }
    setGesucht(mitGesucht ? { e, n, name } : null); setWahl(um('schweiz')); setLaedt(true); setFehler(null)
    void (async () => {
      const [gross, mittel, region] = await Promise.all([stufeLaden('gross', um('schweiz'), null),
        tief('mittel') ? stufeLaden('mittel', um('gross'), null) : null, tief('region') ? stufeLaden('region', um('mittel'), null) : null])
      const bRegion = region && einzeln(um('mittel'), region)
      const ort = bRegion && tief('ort') ? await stufeLaden('ort', um('region'), bRegion) : null
      const bOrt = ort && einzeln(um('region'), ort)
      const nah = bOrt && tief('nah') ? await stufeLaden('nah', um('ort'), bOrt) : null
      if (weg) return
      setGelaende((a) => ({ ...a, gross: einzeln(um('schweiz'), gross), mittel: mittel && einzeln(um('gross'), mittel), region: bRegion, ort: bOrt, nah: nah && einzeln(um('ort'), nah) }))
      setStufe(ziel); setWahl(null); if (!inDerBrille && orteEin) setOrteAn(true)
    })().catch((x) => { if (!weg) setFehler((x as Error).message) }).finally(() => { if (!weg) setLaedt(false) })
  }
  // eine gemerkte oder geteilte Ansicht öffnen: Schalter, Ton und Zeit gleich, dann die Felder, zuletzt die Kamera (ansichtKamera)
  const schalterSetzen = (sch: Record<string, boolean>) => {
    const setzen: Record<string, (v: boolean) => void> = { orte: setOrteAn, gebaeude: setGebaeudeAn, baeume: setBaeumeAn, zuege: setZuegeAn, schiffe: setSchiffeAn,
      autos: setAutosAn, menschen: setMenschenAn, wandern: setWandern, hoehen: setScheiben, gipfel: setGipfelAn, wolken: setWolkenAn, wind: setWindAn, sonne: setSonnenAn }
    for (const [k, v] of Object.entries(sch)) setzen[k]?.(v)
  }
  const ansichtOeffnenRef = useRef<(a: GemerkteAnsicht) => void>(() => {})
  useEffect(() => {
    const q = new URLSearchParams(window.location.hash.split('?')[1] ?? '')
    const code = q.get('ansicht')
    if (code) {
      history.replaceState(history.state, '', window.location.pathname + window.location.search + window.location.hash.split('?')[0])
      const a = ansichtAusCode(code)
      if (a) ansichtOeffnenRef.current(a)
      return () => ketteWeg.current?.()
    }
    const lat = Number(q.get('lat')), lon = Number(q.get('lon')), name = q.get('name') ?? tr('Bahnhof')
    if (!q.get('lat') || !Number.isFinite(lat) || !Number.isFinite(lon)) return
    // die Adresse ohne den Ort, damit «Zurück» und Neuladen nicht wieder eintauchen
    history.replaceState(history.state, '', window.location.pathname + window.location.search + window.location.hash.split('?')[0])
    let [e, n] = lv95(lat, lon)
    // zurück aus dem Führerstand mit den Zügen an (zuege=1); im selben Tab dazu alle Schalter, der Ton und die Stufe wie beim Wechsel (Michael,
    // 2026-11-11: «alle Knöpfe identisch bleiben»), die Kamera sucht dann den Zug (rueckkehr in der Ansicht der Züge)
    const rk = q.get('zuege') === '1' ? rueckkehr : null
    if (q.get('zuege') === '1') setZuegeAn(true)
    if (rk) {
      schalterSetzen(rk.schalter)
      stummSetzen(rk.stumm)
      rk.bis = performance.now() + RUECKKEHR_SUCHEN_MS
    } else rueckkehrMerken(null)
    // ein Tunnel mit seinem Verlauf (weg=Breite,Länge_…): die Mitte seines Verlaufs und die kleinste Stufe, in die er ganz passt, auch wenn das
    // Feld auf das Raster der Stufe darüber rückt (Michael, 2026-11-07: «Beim Anzeigen von Tunnel mit grosser Länge muss ein entsprechend anderer
    // Ausschnitt angezeigt werden»); ohne Verlauf wie beim Bahnhof das Feld von 1 km
    const punkte = (q.get('weg') ?? '').split('_').map((t) => t.split(',').map(Number))
      .filter((t) => t.length === 2 && t.every(Number.isFinite)).map(([la, lo]) => lv95(la, lo) as [number, number])
    let ziel: Stufe = rk ? rk.stufe : 'nah'
    if (punkte.length > 1) {
      const es = punkte.map((p) => p[0]), ns = punkte.map((p) => p[1])
      e = (Math.min(...es) + Math.max(...es)) / 2; n = (Math.min(...ns) + Math.max(...ns)) / 2
      const weite = Math.max(Math.max(...es) - Math.min(...es), Math.max(...ns) - Math.min(...ns))
      const kette: Array<[Stufe, Exclude<Stufe, 'nah'>]> = [['nah', 'ort'], ['ort', 'region'], ['region', 'mittel'], ['mittel', 'gross'], ['gross', 'schweiz']]
      ziel = (kette.find(([, ueber]) => FELD_M[ueber] >= weite * TUNNEL_RAND + RASTER_M[ueber]) ?? kette[kette.length - 1])[0]
      setStrich(punkte)
    } else setStrich(null)
    ketteLaden(e, n, name, ziel, !rk)
    return () => ketteWeg.current?.()
  }, [])
  // zu zweit (Michael, 2026-11-10, Vorschlag 13: «Erklär mir noch 13 … Dann bauen wenn ich schlafe?»): wer den Raum eröffnet, führt; die anderen folgen
  // bei jeder Änderung des Führenden seinen Feldern je Stufe, der Stufe, der Wahl, den Schaltern und der Zeit; dazwischen kann jeder selbst schauen.
  // Angesetzte Stücke (+ und −) folgen seit 2026-11-16 ebenso (Michael: «wenn man den Ausschnitt-Block erweitert (mit dem +) dass sich dies nur auf die eigene
  // Rolle auswirkt … sodass auch die andere Person den erweiterten Ausschnitt sieht»), wo das Gerät so viele Stücke halten kann (hoechstens()).
  // Lage und Zeigen: src/zuzweit.ts, die Figuren in der Ansicht
  const [raum, setRaum] = useState<string | null>(() => {
    const r = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('raum')?.toUpperCase() ?? null
    return r && /^[A-Z]{4}$/.test(r) ? r : null
  })
  const [fuehreSeit, setFuehreSeit] = useState<number | null>(null)
  const [zuZweitOffen, setZuZweitOffen] = useState(false)
  const zweitTafelRef = useRef<HTMLDivElement>(null)
  const [raumCode, setRaumCode] = useState('')
  const [raumFehler, setRaumFehler] = useState<string | null>(null)
  const lageRef = useRef<(() => Lage | null) | null>(null)
  // Zeichnen zu zweit (Michael, 2026-11-16: «Sobald man zu zweit auf dem Modell ist, soll die führende Rolle in die Karte mit neu eingeblendeten Werkzeugen
  // etwas anzeigen können … punktuell oder auch beispielsweise ein Feld einzeichnen», «Ja gerne, alle drei Werkzeuge bauen»): wer führt, setzt Stecknadeln,
  // zeichnet Linien und Flächen; die anderen sehen sie mit dem Stand (ZEICHNEN_* gewählt)
  const [zeichnungen, setZeichnungen] = useState<Zeichnung[]>([])
  const [werkzeug, setWerkzeug] = useState<Zeichnung['art'] | null>(null)
  const [entwurf, setEntwurf] = useState<Array<[number, number]>>([])
  const [nadelText, setNadelText] = useState('')
  const zeichnenFertig = () => {
    if (werkzeug && entwurf.length >= (werkzeug === 'flaeche' ? 3 : 2)) setZeichnungen((z) => [...z, { art: werkzeug, p: entwurf }].slice(-ZEICHNEN_HOECHSTENS))
    setEntwurf([])
  }
  const zeichnenKlick = (e: number, n: number, weiteM: number) => {
    const q: [number, number] = [Math.round(e), Math.round(n)]
    if (werkzeug === 'punkt') {
      const nr = zeichnungen.filter((z) => z.art === 'punkt').length + 1
      setZeichnungen((z) => [...z, { art: 'punkt' as const, p: [q], text: nadelText.trim().slice(0, ZEICHNEN_TEXT_LAENGE) || String(nr) }].slice(-ZEICHNEN_HOECHSTENS))
      setNadelText('')
    } else if (werkzeug === 'flaeche' && entwurf.length >= 3 && Math.hypot(q[0] - entwurf[0][0], q[1] - entwurf[0][1]) < weiteM * ZEICHNEN_SCHLIESSEN) {
      // ein Tipp nahe beim ersten Punkt schliesst die Fläche
      setZeichnungen((z) => [...z, { art: 'flaeche' as const, p: entwurf }].slice(-ZEICHNEN_HOECHSTENS)); setEntwurf([])
    } else if (werkzeug && entwurf.length < ZEICHNEN_PUNKTE) setEntwurf((x) => [...x, q])
  }
  const fuehrend = !!raum && fuehreSeit !== null
  // wer nicht mehr führt, zeichnet nicht weiter
  useEffect(() => { if (!fuehrend) { setWerkzeug(null); setEntwurf([]) } }, [fuehrend])
  const meineZeichnungen: Zeichnung[] = werkzeug && werkzeug !== 'punkt' && entwurf.length ? [...zeichnungen, { art: werkzeug, p: entwurf, entwurf: true }] : zeichnungen
  const standJetzt: Stand = {
    stufe,
    felder: Object.fromEntries((['gross', 'mittel', 'region', 'ort', 'nah'] as const)
      .filter((s) => gelaende[s] && STUFEN.indexOf(s) <= STUFEN.indexOf(stufe)).map((s) => [s, gelaende[s]!.anker])),
    ausdehnung: Object.fromEntries((['gross', 'mittel', 'region', 'ort', 'nah'] as const)
      .filter((s) => gelaende[s] && STUFEN.indexOf(s) <= STUFEN.indexOf(stufe)).map((s) => [s, [...gelaende[s]!.di, ...gelaende[s]!.dj]])),
    wahl,
    schalter: { orte: orteAn, gebaeude: gebaeudeAn, baeume: baeumeAn, zuege: zuegeAn, schiffe: schiffeAn, autos: autosAn, menschen: menschenAn, wandern, hoehen: scheiben, gipfel: gipfelAn,
      wolken: wolkenAn, wind: windAn, sonne: sonnenAn },
    zeit: jetztAn ? null : versatzMs,
    zeichnungen: meineZeichnungen,
  }
  const zuZweitRef = useRef({ stand: standJetzt, seit: fuehreSeit })
  zuZweitRef.current = { stand: standJetzt, seit: fuehreSeit }
  const { andere, fehler: raumWeg, verbunden: raumVerbunden } = useZuZweit(raum, () => {
    const l = lageRef.current?.()
    if (!l) return null
    const { stand: st, seit } = zuZweitRef.current
    return seit !== null ? { ...l, fuehrt: true, seit, stand: st } : l
  })
  // führen zwei, gilt das spätere
  useEffect(() => {
    if (fuehreSeit !== null && andere.some((a) => a.fuehrt && (a.seit ?? 0) > fuehreSeit)) setFuehreSeit(null)
  }, [andere, fuehreSeit])
  const fuehrer = fuehreSeit === null ? andere.filter((a) => a.fuehrt && a.stand).sort((a, c) => (c.seit ?? 0) - (a.seit ?? 0))[0] : undefined
  const fuehrerStand = fuehrer?.stand ? JSON.stringify(fuehrer.stand) : ''
  // mit dem Blick des Führenden (Michael, 2026-11-10: «dass die folgende Person auch gleich die Perspektive der führenden Person sehen würde»):
  // am Anfang an, eigenes Drehen oder Zoomen beendet es, der Knopf «Blick folgen» holt es zurück
  const [blickFolgen, setBlickFolgen] = useState(true)
  const folgtLaedt = useRef(false), folgtNochmals = useRef<Stand | null>(null)
  const folgen = (st: Stand) => {
    const setzen: Record<string, [boolean, (v: boolean) => void]> = { orte: [orteAn, setOrteAn], gebaeude: [gebaeudeAn, setGebaeudeAn],
      baeume: [baeumeAn, setBaeumeAn], zuege: [zuegeAn, setZuegeAn], schiffe: [schiffeAn, setSchiffeAn], autos: [autosAn, setAutosAn], menschen: [menschenAn, setMenschenAn], wandern: [wandern, setWandern],
      hoehen: [scheiben, setScheiben], gipfel: [gipfelAn, setGipfelAn], wolken: [wolkenAn, setWolkenAn], wind: [windAn, setWindAn], sonne: [sonnenAn, setSonnenAn] }
    for (const [k, v] of Object.entries(st.schalter)) if (setzen[k] && setzen[k][0] !== v) setzen[k][1](v)
    if (st.zeit === null) { if (!jetztAn) zeitSchieben('jetzt', 0) }
    else if (jetztAn || Math.abs(versatzMs - st.zeit) > 60_000) { setJetztAn(false); setVersatzMs(st.zeit) }
    const kette = (['gross', 'mittel', 'region', 'ort', 'nah'] as const).filter((s) => st.felder[s])
    const gleich = (a: Feld | null | undefined, c: Feld) => !!a && a.e === c.e && a.n === c.n && a.seite === c.seite
    // die Ausdehnung des Führenden, wenn dieses Gerät so viele Stücke halten kann, sonst nur das erste Feld
    const ziel = (s: Stufe): [number, number, number, number] => {
      const a = st.ausdehnung?.[s]
      return a && (a[1] - a[0] + 1) * (a[3] - a[2] + 1) <= hoechstens() ? a : [0, 0, 0, 0]
    }
    const gleichAus = (b: Bestand | null | undefined, a: [number, number, number, number]) => !!b && b.di[0] === a[0] && b.di[1] === a[1] && b.dj[0] === a[2] && b.dj[1] === a[3]
    const ab = kette.findIndex((s) => !gleich(gelaende[s]?.anker, st.felder[s]) || !gleichAus(gelaende[s], ziel(s)))
    if (ab === -1) { setStufe(st.stufe as Stufe); setWahl(st.wahl); return }
    if (folgtLaedt.current) { folgtNochmals.current = st; return }
    folgtLaedt.current = true; setLaedt(true); setFehler(null)
    void (async () => {
      const neu: Partial<Record<Stufe, Bestand>> = {}
      for (const s of kette.slice(ab)) {
        const unter = s === 'ort' || s === 'nah' ? (neu[DARUEBER[s]] ?? gelaende[DARUEBER[s]]) : null
        const alt = gelaende[s]
        // dasselbe erste Feld: die vorhandenen Stücke weiter brauchen, nur die fehlenden laden
        const da = alt && gleich(alt.anker, st.felder[s]) ? alt : einzeln(st.felder[s], await stufeLaden(s, st.felder[s], unter ?? null))
        const a = ziel(s), teile = new Map<string, Gelaende>()
        const fehlt: Array<[number, number]> = []
        for (let i = a[0]; i <= a[1]; i++) for (let j = a[2]; j <= a[3]; j++) {
          const t = da.teile.get(`${i}_${j}`)
          if (t) teile.set(`${i}_${j}`, t); else fehlt.push([i, j])
        }
        const geladen = await Promise.all(fehlt.map(([i, j]) => stufeLaden(s, teilFeld(da, i, j), s === 'region' ? null : unter ?? null)))
        fehlt.forEach(([i, j], x) => teile.set(`${i}_${j}`, geladen[x]))
        neu[s] = { anker: da.anker, teile, di: [a[0], a[1]], dj: [a[2], a[3]] }
      }
      setGelaende((a) => ({ ...a, ...danach(kette[ab]), ...neu }))
      setStufe(st.stufe as Stufe); setWahl(st.wahl)
    })().catch((x) => setFehler((x as Error).message)).finally(() => {
      folgtLaedt.current = false; setLaedt(false)
      const n = folgtNochmals.current; folgtNochmals.current = null
      if (n) folgen(n)
    })
  }
  useEffect(() => { if (fuehrer?.stand) folgen(fuehrer.stand) }, [fuehrerStand]) // eslint-disable-line react-hooks/exhaustive-deps
  const raumLink = raum ? `${window.location.origin}${window.location.pathname}#${AUF_3DLAND ? '' : '/3dland'}?raum=${raum}` : ''
  const eintauchenAktuell = useRef<() => void>(() => {})
  eintauchenAktuell.current = () => { if (wahl && stufe !== 'nah' && !laedt) void eintauchen() }
  async function eintauchen() {
    if (!wahl || laedt) return
    setLaedt(true); setFehler(null)
    try {
      if (stufe === 'nah') return
      const nachher = DARUNTER[stufe]
      const g = await stufeLaden(nachher, wahl, gelaende[stufe])
      setGelaende((a) => ({ ...a, ...danach(nachher), [nachher]: einzeln(wahl, g) })); setStufe(nachher)
      // nach einer Suche auch in der nächsten Stufe das Feld um den Ort (Michael, 2026-10-23: «bei allen Eintauchstufen mit dem roten
      // Kasten markiert»), sofern er im gewählten Feld liegt
      const imGewaehlten = gesucht && Math.abs(gesucht.e - wahl.e) <= wahl.seite / 2 && Math.abs(gesucht.n - wahl.n) <= wahl.seite / 2
      setWahl(imGewaehlten ? feldUmGesucht(nachher) : null)
      // nach dem Eintauchen die Orte der neuen Stufe mit ihren Masten (Michael, 2026-10-24: «beim Eintauchen wieder neue Ortschaften»)
      // in der Brille bleibt «Orte», wie es gestellt ist (Michael, 2026-11-09)
      if (!inDerBrille) setOrteAn(true)
    } catch (e) { setFehler((e as Error).message) } finally { setLaedt(false) }
  }
  const knoepfe = useMemo<Knoepfe | null>(() => {
    if (grob(stufe) || !aktuell) return null
    const breit = aktuell.di[1] - aktuell.di[0] + 1, hoch = aktuell.dj[1] - aktuell.dj[0] + 1, max = hoechstens()
    const ow = breit < JE_RICHTUNG && (breit + 1) * hoch <= max, ns = hoch < JE_RICHTUNG && breit * (hoch + 1) <= max
    return { plus: { n: true, s: true, o: true, w: true }, wachsen: { n: ns, s: ns, o: ow, w: ow }, minus: { n: hoch > 1, s: hoch > 1, o: breit > 1, w: breit > 1 } }
  }, [stufe, aktuell])
  /** an einer Seite eine Reihe Stücke ansetzen oder wegnehmen; die Stufen darunter gelten dann nicht mehr */
  async function erweitern(seite: Seite, plus: boolean, schieben = false) {
    if (grob(stufe) || !aktuell || !knoepfe || laedt) return
    const b = aktuell
    if (!plus && !knoepfe.minus[seite]) { setMeldung(tr('Ein Stück bleibt immer: kleiner geht es nicht.')); return }
    const di: [number, number] = [...b.di], dj: [number, number] = [...b.dj]
    const neu: Array<[number, number]> = []
    // grösser geht es nicht (höchstens JE_RICHTUNG Stücke in eine Richtung und hoechstens() im Ganzen, so viel muss die Grafik
    // halten): dann fällt gegenüber eine Reihe weg, das Modell rückt um ein Stück
    // schieben: bei der Zugverfolgung immer hinten eine Reihe weg, das Feld bleibt gleich gross (seit 2026-12-08)
    if (plus && (schieben || !knoepfe.wachsen[seite])) {
      if (seite === 'o') di[0]++; else if (seite === 'w') di[1]--; else if (seite === 'n') dj[0]++; else dj[1]--
    }
    if (plus) {
      if (seite === 'o' || seite === 'w') {
        const i = seite === 'o' ? ++di[1] : --di[0]
        for (let j = dj[0]; j <= dj[1]; j++) neu.push([i, j])
      } else {
        const j = seite === 'n' ? ++dj[1] : --dj[0]
        for (let i = di[0]; i <= di[1]; i++) neu.push([i, j])
      }
    } else if (seite === 'o') di[1]--; else if (seite === 'w') di[0]++; else if (seite === 'n') dj[1]--; else dj[0]++
    setLaedt(true); setFehler(null); setMeldung(null)
    try {
      const teile = new Map([...b.teile].filter(([k]) => {
        const [i, j] = k.split('_').map(Number)
        return i >= di[0] && i <= di[1] && j >= dj[0] && j <= dj[1]
      }))
      const unter = gelaende[DARUEBER[stufe]]
      const geladen = await Promise.all(neu.map(([i, j]) => stufeLaden(stufe, teilFeld(b, i, j), stufe === 'region' ? null : unter)))
      neu.forEach(([i, j], x) => teile.set(`${i}_${j}`, geladen[x]))
      // der Anker bleibt, auch wenn sein Stück wegfällt: die Lage der anderen bezieht sich auf ihn
      const nb: Bestand = { anker: b.anker, teile, di, dj }
      setGelaende((a) => ({ ...a, ...danach(stufe), [stufe]: nb }))
      setWahl(null)
    } catch (e) { setFehler((e as Error).message) } finally { setLaedt(false) }
  }

  /** ein gesuchter Ort: zurück in die ganze Schweiz, das Feld um ihn gewählt (Michael, 2026-10-23: «Orte mit einer Suchfunktion orten») */
  function ortWaehlen(e: number, n: number, name: string) {
    const r = RASTER_M.schweiz
    setGesucht({ e, n, name })
    setStufe('schweiz')
    setWahl({ e: Math.round(e / r) * r, n: Math.round(n / r) * r, seite: FELD_M.schweiz })
  }
  // nur in einer Testfassung (VITE_S3D_TEST): ein Feld von aussen wählen
  const erweiternTest = useRef(erweitern)
  erweiternTest.current = erweitern
  useEffect(() => {
    if (!import.meta.env.VITE_S3D_TEST) return
    ;(window as unknown as { s3d: unknown }).s3d = { stand: () => zuZweitRef.current.stand, schalter: () => zuZweitRef.current.stand.schalter, waehle: (e: number, n: number, seite: number) => setWahl({ e, n, seite }), wind: () => setWindAn((x) => !x), orte: () => setOrteAn((x) => !x), zuege: () => setZuegeAn((x) => !x), schiffe: () => setSchiffeAn((x) => !x), autos: () => setAutosAn((x) => !x), menschen: () => setMenschenAn((x) => !x), wolken: () => setWolkenAn((x) => !x), zugZeit: (min: number) => { zugTest.versatzMin = min }, gipfel: () => setGipfelAn((x) => !x), hoehen: () => setScheiben((x) => !x), gebaeude: () => setGebaeudeAn((x) => !x), baeume: () => setBaeumeAn((x) => !x), wetter: () => setWindAn((x) => !x), sonne: () => setSonnenAn((x) => !x), zeit: (m: number) => zeitSetzenRef.current(tagRef.current, m), plus: (seite: Seite) => void erweiternTest.current(seite, true) }
  }, [])
  const zurueck = (s: Stufe) => { setWahl(feldUmGesucht(s)); setStufe(s) }
  /** ein km-Knopf: hinaus wie bisher, hinein um den gewählten oder verfolgten Zug, sonst um die Mitte des Blicks; der Zug kommt mit (stufenWechsel) */
  const stufeKnopf = (s: Stufe) => {
    if (laedt) return
    const z = zugJetzt?.() ?? null
    if (z) {
      const f = STUFE_KM[s] / STUFE_KM[stufe]
      stufenWechsel = { fahrt: z.fahrt, versatz: [z.versatz[0] * f, z.versatz[1] * f, z.versatz[2] * f], stufe: s, bis: performance.now() + 30_000, folgt: z.folgt }
    } else stufenWechsel = null
    if (STUFEN.indexOf(s) < STUFEN.indexOf(stufe)) { zurueck(s); return }
    const l = z ? null : lageRef.current?.()
    const e = z ? z.e : l?.blick[0], n = z ? z.n : l?.blick[1]
    if (e === undefined || n === undefined) return
    void tauchenUm(s, e, n)
  }
  /** von der jetzigen Stufe hinunter bis ziel, je Stufe das Feld um (e, n) */
  async function tauchenUm(ziel: Stufe, e: number, n: number) {
    setLaedt(true); setFehler(null)
    try {
      let jetzt = stufe, unter = jetzt === 'schweiz' ? null : gelaende[jetzt]
      const neu: Partial<Record<Stufe, Bestand>> = {}
      while (jetzt !== ziel && jetzt !== 'nah') {
        const r = RASTER_M[jetzt], feld: Feld = { e: Math.round(e / r) * r, n: Math.round(n / r) * r, seite: FELD_M[jetzt] }
        const nach = DARUNTER[jetzt]
        const g = await stufeLaden(nach, feld, nach === 'gross' || nach === 'mittel' || nach === 'region' ? null : unter)
        unter = einzeln(feld, g); neu[nach] = unter; jetzt = nach
      }
      setGelaende((a) => ({ ...a, ...danach(stufe), ...neu })); setStufe(ziel); setWahl(null)
      if (!inDerBrille) setOrteAn(true)
    } catch (x) { setFehler((x as Error).message) } finally { setLaedt(false) }
  }
  /**
   * Ansicht mit dem verfolgten Zug verschieben (seit 2026-12-08, Michael: «Ist es möglich bei der Zugverfolgung die Ansichten zu verschieben? Sonst verliert
   * man den Zug wenn er den Rand erreicht?»): folgt die Kamera einem Zug in den Feldern von 4 km oder 1 km und kommt er näher als RAND_ANTEIL der
   * Seitenlänge an den Rand des Modells, wird das Feld neu um ihn geladen, ab der obersten Stufe, deren Feld ihn nicht mehr mit diesem Rand enthält;
   * die Kamera bleibt im selben Winkel und Abstand zu ihm (stufenWechsel); Anteil gewählt
   */
  const verschiebtSich = useRef(false)
  useEffect(() => {
    if (stufe !== 'ort' && stufe !== 'nah') return
    const RAND_ANTEIL = 0.18
    const drin = (b: Bestand | null | undefined, e: number, n: number) => {
      if (!b) return false
      const w = b.anker.seite, rand = w * RAND_ANTEIL
      return e > b.anker.e + (b.di[0] - 0.5) * w + rand && e < b.anker.e + (b.di[1] + 0.5) * w - rand
        && n > b.anker.n + (b.dj[0] - 0.5) * w + rand && n < b.anker.n + (b.dj[1] + 0.5) * w - rand
    }
    const uhr = window.setInterval(() => {
      if (laedt || verschiebtSich.current || inDerBrille) return
      const z = zugJetzt?.()
      if (!z?.folgt || drin(gelaende[stufe], z.e, z.n)) return
      stufenWechsel = { fahrt: z.fahrt, versatz: z.versatz, stufe, bis: performance.now() + 30_000, folgt: true }
      // vorne, an der Seite, der er am nächsten ist, eine Reihe Stücke anbauen und hinten eine abbauen, das Feld bleibt gleich gross (erweitern mit
      // schieben; Michael, 2026-12-08: «Ich meinte ABbauen»); nur wenn er auch das Feld darüber verlässt, wird alles neu um ihn geladen (Michael, 2026-12-08: «Dafür kann er ja
      // weiter hinten wieder entsprechend anbauen gell»)
      const b = gelaende[stufe]
      if (b && drin(gelaende[DARUEBER[stufe]], z.e, z.n)) {
        const w = b.anker.seite
        const abstand: Array<[Seite, number]> = [['w', z.e - (b.anker.e + (b.di[0] - 0.5) * w)], ['o', b.anker.e + (b.di[1] + 0.5) * w - z.e],
          ['s', z.n - (b.anker.n + (b.dj[0] - 0.5) * w)], ['n', b.anker.n + (b.dj[1] + 0.5) * w - z.n]]
        const seite = abstand.sort((x, y) => x[1] - y[1])[0][0]
        verschiebtSich.current = true
        void erweitern(seite, true, true).finally(() => { verschiebtSich.current = false })
        return
      }
      // ab wo neu laden: die oberste Stufe (16 km, 4 km), deren Feld ihn noch sicher enthält, bleibt
      let ab: Stufe = 'mittel'
      if (drin(gelaende.region, z.e, z.n)) ab = 'region'
      if (stufe === 'nah' && drin(gelaende.ort, z.e, z.n)) ab = 'ort'
      verschiebtSich.current = true
      const ziel = stufe
      void (async () => {
        try {
          let jetzt: Stufe = ab, unter = ab === 'mittel' ? null : gelaende[ab]
          const neu: Partial<Record<Stufe, Bestand>> = {}
          while (jetzt !== ziel && jetzt !== 'nah') {
            const r = RASTER_M[jetzt], feld: Feld = { e: Math.round(z.e / r) * r, n: Math.round(z.n / r) * r, seite: FELD_M[jetzt] }
            const nach: Exclude<Stufe, 'schweiz'> = DARUNTER[jetzt as Exclude<Stufe, 'nah'>]
            const g = await stufeLaden(nach, feld, nach === 'region' ? null : unter)
            unter = einzeln(feld, g); neu[nach] = unter; jetzt = nach
          }
          setGelaende((a) => ({ ...a, ...neu }))
        } catch (x) { setFehler((x as Error).message) } finally { verschiebtSich.current = false }
      })()
    }, 1000)
    return () => window.clearInterval(uhr)
  }, [stufe, gelaende, laedt])
  const eineZurueck = () => {
    if (stufe === 'schweiz') setWahl(null); else zurueck(DARUEBER[stufe])
  }
  const titel = (f: Feld | null) => {
    const i = f ? feldInhalt(f, zusatz) : null
    return i?.orte[0] ? tr('um {ort}', { ort: i.orte[0] }) : i?.gipfel ? tr('am {gipfel}', { gipfel: i.gipfel.name }) : 'Feld'
  }
  // gemerkte Ansichten (Michael, 2026-11-12: «User sollen individuelle Perspektiven und deren Einstellung der Knöpfe als Favoriten abspeichern
  // können», «Ja bitte bauen, mit Link teilen»): nur auf diesem Gerät, die neueste zuoberst, höchstens ANSICHTEN_HOECHSTENS
  const [ansichten, setAnsichten] = useState<GemerkteAnsicht[]>(() => {
    try {
      const l = JSON.parse(localStorage.getItem(ANSICHTEN_SCHLUESSEL) ?? '[]')
      return Array.isArray(l) ? l.filter((a) => a && typeof a.name === 'string' && STUFEN.includes(a.stufe)) : []
    } catch { return [] }
  })
  useEffect(() => { try { localStorage.setItem(ANSICHTEN_SCHLUESSEL, JSON.stringify(ansichten)) } catch { /* ohne Speicher bleibt es in dieser Sitzung */ } }, [ansichten])
  // der Stern im Bild merkt die Ansicht sofort, kurz eine Bestätigung im Bild (Michael, 2026-11-15: «Perspektive merken indem der Stern als Icon im Bild ist»)
  const [gemerkt, setGemerkt] = useState<string | null>(null)
  const gemerktUhr = useRef(0)
  const [geteilt, setGeteilt] = useState<number | null>(null)
  const [ansichtWeg, setAnsichtWeg] = useState<{ a: GemerkteAnsicht; i: number } | null>(null)
  const [ansichtOrdnen, setAnsichtOrdnen] = useState(false)
  const [ansichtUmbenennen, setAnsichtUmbenennen] = useState<{ i: number; name: string } | null>(null)
  const [ansichtTick, setAnsichtTick] = useState(0)
  const ansichtJetzt = (name: string): GemerkteAnsicht => {
    const l = lageRef.current?.(), feld = stufe === 'schweiz' ? null : gelaende[stufe]?.anker
    return { name, stufe, feld: feld ? [feld.e, feld.n] : null, kopf: l && !l.brille ? l.kopf : null, blick: l && !l.brille ? l.blick : null,
      schalter: { ...standJetzt.schalter }, zeit: jetztAn ? null : Date.now() + versatzMs, stumm }
  }
  ansichtOeffnenRef.current = (a: GemerkteAnsicht) => {
    schalterSetzen(a.schalter)
    stummSetzen(a.stumm)
    if (a.zeit === null) { if (!jetztAn) zeitSchieben('jetzt', 0) } else { setJetztAn(false); setVersatzMs(a.zeit - Date.now()) }
    ansichtKamera = a.kopf && a.blick ? { stufe: a.stufe, feld: a.feld, kopf: a.kopf, blick: a.blick } : null
    setAnsichtTick((x) => x + 1)
    // schon im selben Feld: nur die Kamera, sonst setzte das neu geladene Feld den Blick wieder zurück
    const anker = stufe === 'schweiz' ? null : gelaende[stufe]?.anker
    if (a.stufe === stufe && (stufe === 'schweiz' || (a.feld && anker && Math.abs(anker.e - a.feld[0]) <= 1 && Math.abs(anker.n - a.feld[1]) <= 1))) { setWahl(null); return }
    if (a.stufe === 'schweiz' || !a.feld) ketteLaden(0, 0, a.name, 'schweiz', false)
    else ketteLaden(a.feld[0], a.feld[1], a.name, a.stufe, false, false)
  }
  const laedtRef = useRef(laedt)
  const stufeRef = useRef(stufe)
  stufeRef.current = stufe
  laedtRef.current = laedt
  const ansichtJetztRef = useRef(ansichtJetzt)
  ansichtJetztRef.current = ansichtJetzt
  const zuletztName = stufe === 'schweiz' ? tr('Schweiz') : (gesucht?.name ?? titel(gelaende[stufe]?.anker ?? null).replace(/^(um|am|around|near) /, ''))
  const zuletztNameRef = useRef(zuletztName)
  zuletztNameRef.current = zuletztName
  useEffect(() => {
    if (eigeneSeite) return
    if (ansicht !== 'karte') { zuletzt = null; return }
    // während ein Feld lädt oder die Kamera noch nicht steht, bleibt die Ansicht von vorher
    const merken = () => {
      if (laedtRef.current || ansichtKamera?.stufe === stufeRef.current) return
      const a = ansichtJetztRef.current(zuletztNameRef.current)
      if (a.kopf) zuletzt = a
    }
    const t = window.setInterval(merken, 1000)
    return () => window.clearInterval(t)
  }, [ansicht, eigeneSeite])
  const ansichtLink = (a: GemerkteAnsicht) =>
    `${window.location.origin}${window.location.pathname}${AUF_3DLAND ? '#' : '#/3dland'}?ansicht=${ansichtCode(a)}`
  const ansichtTeilen = async (a: GemerkteAnsicht, i: number) => {
    const url = ansichtLink(a)
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: a.name, url }); return } catch (x) { if ((x as DOMException).name === 'AbortError') return }
    }
    try { await navigator.clipboard.writeText(url); setGeteilt(i); window.setTimeout(() => setGeteilt((g) => g === i ? null : g), 2500) } catch { window.prompt(tr('Link zur Ansicht'), url) }
  }
  // ein geteilter Link, während die Seite schon offen ist
  useEffect(() => {
    const hoeren = () => {
      const code = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('ansicht')
      if (!code) return
      history.replaceState(history.state, '', window.location.pathname + window.location.search + window.location.hash.split('?')[0])
      const a = ansichtAusCode(code)
      if (a) ansichtOeffnenRef.current(a)
    }
    window.addEventListener('hashchange', hoeren)
    return () => window.removeEventListener('hashchange', hoeren)
  }, [])
  const hinweis = aktuell ? [...aktuell.teile.values()].find((t) => t.hinweis)?.hinweis : undefined
  // der volle Name einer Stufe, nur noch als title der Knöpfe (die Zeile darunter ist weg, Michael, 2026-11-15)
  const stufenName = (s: Stufe): string | null => {
    const f = s === 'schweiz' ? null : gelaende[s]
    if (s === 'schweiz') return tr('Schweiz')
    if (!f) return null
    const t = titel(f.anker)
    const km = { gross: '128 km', mittel: '64 km', region: '16 km', ort: '4 km', nah: '1 km' }[s]
    return t === 'Feld' ? km : s === 'region' ? tr('{km}, Region {titel}', { km, titel: t }) : `${km} ${t}`
  }
  const groesse = aktuell && stufe !== 'schweiz' && (aktuell.teile.size > 1)
    ? `${((aktuell.di[1] - aktuell.di[0] + 1) * aktuell.anker.seite / 1000).toLocaleString(zahlOrt())} × ${((aktuell.dj[1] - aktuell.dj[0] + 1) * aktuell.anker.seite / 1000).toLocaleString(zahlOrt())} km`
    : null

  return (
    <div className="px-4 pb-4">
      {!eigeneSeite && <Zurueck onClick={() => { window.location.hash = '#/' }} text="Startseite" />}
      {/* auf 3dland.ch stehen Name und Bildmarke im Bild (Michael, 2026-10-21: «diese Zeilen entfernen») */}
      <h1 className={eigeneSeite ? 'sr-only' : 'mt-4 text-2xl font-bold tracking-tight'}>{eigeneSeite ? tr('3dland: 3D-Land') : 'Virtuelle Schweiz'}</h1>
      {ansicht !== 'karte' && (
        <>
          {ansicht === 'wahl' && <p className="mt-2 leading-relaxed">Die ganze Schweiz als Modell. Wähle ein Feld oder such einen Ort, eine Adresse, einen Gipfel oder See, und tauche ein, bis auf ein Stück
            von 1 km. Mit einer Brille steht das Modell vor dir auf dem Tisch.</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            <a href="#/schweiz3d?karte" className={EINTAUCHEN_KNOPF}>Eintauchen</a>
            {ansicht === 'wahl' && <a href="#/schweiz3d?anleitung" className={ANLEITUNG_KNOPF}>Anleitung</a>}
          </div>
        </>
      )}
      {ansicht === 'karte' && fehler && <Ladefehler className="mt-3" was={tr('Das Gelände konnte nicht geladen werden.')} fehler={fehler} />}
      {ansicht === 'karte' && (<>
      {/* am Desktop taucht ein zweiter Klick in den gewählten Kasten ein (waehlen unten; bis 2026-11-11 ein Doppelklick) */}
      <div
        className={voll ? 'fixed inset-0 z-[80] overflow-hidden bg-[#cfe3f5] dark:bg-[#0d1b2a]'
        // 25 breit, 28 hoch (Michael, 2026-10-25: «im Format 5 Einheiten breit, 7 Einheiten hoch», dann «20% weniger hoch»), auf breiten
        // Bildschirmen so schmal, dass es in 85 % der Höhe passt; bis an den Rand der Seite, ohne Rand und runde Ecken (Michael, 2026-10-25: «Weissen Rahmen um
        // die Karte weglassen. Kartenbild bis an den Rand»), auf 3dland.ch gleich unter dem Auftaktbild; auf 3dland.ch am Desktop seit 2026-11-27 über die ganze Breite des Fensters
        // und 85 % der Höhe hoch (Michael: «Bitte auf dem Desktoop das Auftaktbild und das 3D-Bild auf die ganze Breite skalieren»)
        : `relative -mx-4 ${eigeneSeite ? '' : 'mt-2'} aspect-[25/28] w-[calc(100%+2rem)] overflow-hidden bg-[#cfe3f5] dark:bg-[#0d1b2a] sm:mx-auto sm:w-full sm:max-w-[calc(85vh*25/28)] ${eigeneSeite ? 'xl:mx-[calc(50%-50vw)] xl:aspect-auto xl:h-[85vh] xl:w-auto xl:max-w-none' : ''}`}>
        {aktuell ? (
          <Ansicht b={aktuell} stufe={stufe} wahl={wahl}
                   ansichtTick={ansichtTick}
                   vorFuehrerstand={(z) => rueckkehrMerken({ ...z, schalter: { ...zuZweitRef.current.stand.schalter }, stumm,
                                                             stufe: stufe === 'region' || stufe === 'ort' ? stufe : 'nah' })}
                   waehlen={stufe === 'nah' ? undefined : (e, n) => {
                     // am Desktop (Maus) taucht ein zweiter Klick in den roten Kasten ein (Michael, 2026-11-11: «Auf dem Desktop soll man beim
                     // Auswählen eines Ausschnittes (roter Kasten) diesen nochmals anklicken können, damit man dort eintaucht»; vorher ein Doppelklick)
                     // auf Touch ein Doppeltipp (Michael, 2026-11-14: «Auf Touchmonitoren soll man doppeltippen können zum eintauchen»): der erste Tipp wählt,
                     // ein zweiter bis DOPPELTIPP_MS danach im gewählten Kasten taucht ein
                     const imKasten = !!wahl && Math.abs(e - wahl.e) <= wahl.seite / 2 && Math.abs(n - wahl.n) <= wahl.seite / 2
                     const jetztMs = performance.now(), doppelt = jetztMs - letzterTipp.current < DOPPELTIPP_MS
                     letzterTipp.current = jetztMs
                     if (imKasten && (window.matchMedia('(pointer: fine)').matches || doppelt)) {
                       letzterTipp.current = 0
                       window.setTimeout(() => eintauchenAktuell.current(), 30)
                       return
                     }
                     const r = RASTER_M[stufe], s = FELD_M[stufe]
                     const w = { e: Math.round(e / r) * r, n: Math.round(n / r) * r, seite: s }
                     // nur in einer Testfassung (VITE_S3D_TEST): das gewählte Feld in die Konsole
                     if (import.meta.env.VITE_S3D_TEST) console.log('feld', JSON.stringify(w))
                     setWahl(w); setGesucht(null)
                   }} abwaehlen={() => { setWahl(null); setGesucht(null) }} eintauchen={() => void eintauchen()} zurueck={eineZurueck} info={info} brilleRef={brille} zusatz={zusatz}
                   knoepfe={knoepfe} erweitern={(s, p) => void erweitern(s, p)} scheiben={scheiben}
                   gebaeude={gebaeudeAn && umweltHier} baeume={baeumeAn && umweltHier} umweltHier={umweltHier} meldung={meldung} wandern={wandern}
                   sonnenAn={sonnenAn} orte={orteAn} gipfel={gipfelAn} schalten={(art) => ({ hoehen: setScheiben, orte: setOrteAn, gipfel: setGipfelAn, wandern: setWandern, gebaeude: setGebaeudeAn, baeume: setBaeumeAn,
                     sonne: setSonnenAn, wind: setWindAn, zuege: setZuegeAn, schiffe: setSchiffeAn, autos: setAutosAn, menschen: setMenschenAn, wolken: setWolkenAn, stehen: setStehen })[art]((x: boolean) => !x)} stehen={stehen && (stufe === 'ort' || stufe === 'nah')} zuegeDa zuege={zuegeAn} schiffe={schiffeAn} autos={autosAn} menschen={menschenAn} wolken={wolkenAn} sonne={stand} sonnenZeilen={sonnenZeilen} jetztAn={jetztAn} standort={standort}
                   windAn={windAn} windWerte={windPl.map((p) => ({ wind: windBei(p, windZeit), name: p.station?.name ?? null }))} windOrte={windOrte} nieder={niederJetzt} niederModell={setNiederBild}
                   zeitSchieben={zeitSchieben} vollbild={voll} strich={strich} andere={andere} lageRef={lageRef}
                   zeichnungen={fuehrend ? meineZeichnungen : raum ? (fuehrer?.stand?.zeichnungen ?? []) : []}
                   zeichnenKlick={fuehrend && werkzeug ? zeichnenKlick : null}
                   folgeId={blickFolgen && fuehrer ? fuehrer.id : null} blickLos={() => setBlickFolgen(false)} />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-sbb-metal">{tr('Die Schweiz wird geladen …')}</div>
        )}
        <Ladebalken inKarte />
        {/* die Schalter auf dem Bildschirm als feste Symbole am rechten Rand des Bilds, an den Wänden nur noch in der Brille (Michael, 2026-11-14:
            «Die Knöpfe machen Sinn aber nur in der Brille und XR. Ansonsten aus den Wänden entfernen und auf dem Fenster mit Icons nachbauen. So sind
            sie fix und müssen nicht gesucht werden»); dieselbe Reihenfolge und dieselben Farben wie an den Wänden, was in der Stufe nicht geht, bleibt
            blass an seinem Platz */}
        <div className={`absolute right-2 ${voll ? 'top-14' : 'top-2'} z-[5] ${zweiSpalten ? 'grid grid-flow-col grid-rows-6 gap-2 [direction:rtl]' : vollSpalten ? 'grid grid-flow-col gap-2 [direction:rtl]' : 'flex flex-col gap-2'}`}
             style={{ ...(desktop ? { zoom: DESKTOP_KNOPF_MASS } : {}), ...(vollSpalten ? { gridTemplateRows: `repeat(${vollZeilen}, auto)` } : {}) }}>
          {/* auf Handy und Tablet ausserhalb des Vollbilds in zwei Spalten, sonst reicht die Höhe nicht bis über die Knöpfe unten */}
          {SCHALTER_SYMBOLE.map(({ art, name, nurFeld, nurNah, nichtGrob, symbol }) => {
            const an = ({ orte: orteAn, zuege: zuegeAn, schiffe: schiffeAn, autos: autosAn, menschen: menschenAn, wandern, hoehen: scheiben,
                          gipfel: gipfelAn, wolken: wolkenAn, wind: windAn, sonne: sonnenAn } as Record<string, boolean>)[art]
            const gesperrt = (nurFeld && stufe !== 'ort' && stufe !== 'nah') || (nurNah && stufe !== 'nah') || (nichtGrob && grob(stufe))
            const setzen = ({ orte: setOrteAn, zuege: setZuegeAn, schiffe: setSchiffeAn, autos: setAutosAn, menschen: setMenschenAn, wandern: setWandern,
                              hoehen: setScheiben, gipfel: setGipfelAn, wolken: setWolkenAn, wind: setWindAn, sonne: setSonnenAn } as Record<string, (f: (x: boolean) => boolean) => void>)[art]
            const leuchtet = an && !gesperrt
            return (
              <button key={art} type="button" disabled={gesperrt} aria-pressed={leuchtet}
                      onClick={() => { knopfTon(!an); setzen((x) => !x) }}
                      aria-label={gesperrt ? tr('{name} (in dieser Stufe nicht)', { name: tr(name) }) : tr(name)} title={gesperrt ? tr('{name}: in dieser Stufe nicht', { name: tr(name) }) : tr(name)}
                      // an: eingedrückt (Schatten nach innen) und das Zeichen 30° gegen den Uhrzeigersinn gedreht, aus: erhaben mit Schatten nach aussen
                      // (Michael, 2026-11-14: «Icon müssen klarer aktiv resp nicht aktiv sein. Evtl durch Schatten nach innen? Zudem im aktiven Zustand das
                      // Zeichen im Icon um 30 Grad gegen Uhrzeigersinn drehen»)
                      className={`flex size-8 flex-none items-center justify-center rounded-lg border transition-shadow ${leuchtet ? KNOPF_AN : KNOPF_AUS} ${gesperrt ? 'opacity-40 shadow-none' : ''}`}>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                     className="transition-transform duration-200" style={gedreht(leuchtet)}>{symbol}</svg>
              </button>
            )
          })}
        </div>
        {/* unten rechts die Suche, die Lupe, Mein Standort, XR und Vollbild, gleich gross nebeneinander (Michael, 2026-10-25: «Mein GPS-Standort soll
            neben dem … Vollbild-Icon sein. Gleiche Grösse nebeneinander»; «Button Mit VR-Brille neu benennen: XR … gleiche Größe und neben
            den anderen Icons»; «Suchmaske und Icons unten rechts im Kartenbild») */}
        {gemerkt && (
          <div role="status" className="pointer-events-none absolute bottom-12 right-2 z-10 max-w-[calc(100%-1rem)] truncate rounded-lg bg-sbb-anthracite px-3 py-1.5 text-sm text-white shadow">
            {tr('«{name}» gemerkt, unten in der Liste', { name: gemerkt })}
          </div>
        )}
        <div className="absolute bottom-2 right-2 flex max-w-[calc(100%-1rem)] items-center gap-2" style={desktop ? { zoom: DESKTOP_KNOPF_MASS, maxWidth: `calc((100% - 1rem) / ${DESKTOP_KNOPF_MASS})` } : undefined}>
          {/* eine Stufe hinaus, hinein geht es mit «Eintauchen» (Michael, 2026-10-30: «Die Fokusstufen müssen auch im Vollformat-Modus
              umgeschaltet werden können … wobei man nur hinauszoomen muss»; seit 2026-11-03 auch ausserhalb des Vollbilds, Michael: «Die Lupe zum
              Wegzoomen integrieren. Xr als zweitletztes») */}
          {stufe !== 'schweiz' && (
            <button type="button" onClick={eineZurueck} aria-label={tr('Eine Stufe hinaus')} title={tr('Eine Stufe hinaus')}
                    className={`flex size-8 flex-none items-center justify-center rounded-lg border ${KNOPF_AUS}`}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.2 15.2L21 21M7.5 10.5h6" />
              </svg>
            </button>
          )}
          <button type="button" onClick={() => {
            // immer «Neue Ansicht», umbenennen mit dem Stift (Michael, 2026-11-15: «Neue Ansicht soll heissen "Neue Ansicht" und nicht Schweiz»)
            const name = tr('Neue Ansicht')
            setAnsichten((l) => [ansichtJetzt(name), ...l].slice(0, ANSICHTEN_HOECHSTENS))
            setAnsichtWeg(null)
            setGemerkt(name)
            window.clearTimeout(gemerktUhr.current)
            gemerktUhr.current = window.setTimeout(() => setGemerkt(null), 2500)
          }} aria-label={tr('Ansicht merken')} title={gemerkt ? tr('Ansicht gemerkt') : tr('Ansicht merken')}
                  className={`flex size-8 flex-none items-center justify-center rounded-lg border ${KNOPF_AUS}`}>
            {gemerkt ? <Stern voll /> : <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            </svg>}
          </button>
          <button type="button" onClick={gpsUmschalten} aria-pressed={gpsAn}
                  aria-label={gpsAn ? tr('Mein Standort ausschalten') : tr('Mein Standort zeigen')}
                  title={gpsAn ? (standort ? tr('Mein Standort (aus)') : tr('Standort wird gesucht …')) : tr('Mein Standort')}
                  className={`flex size-8 flex-none items-center justify-center rounded-lg border ${gpsAn ? KNOPF_AN : KNOPF_AUS} ${gpsAn && !standort ? 'animate-pulse' : ''}`}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="transition-transform duration-200" style={gedreht(gpsAn)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="6.5" /><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
              <path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22" />
            </svg>
          </button>
          {(stufe === 'ort' || stufe === 'nah') && (
            <button type="button" onClick={() => setStehen((x) => !x)} aria-pressed={stehen}
                    aria-label={stehen ? tr('Augenhöhe beenden') : tr('Auf Augenhöhe stellen')} title={stehen ? tr('Augenhöhe beenden') : tr('Auf Augenhöhe: hinstellen und umschauen')}
                    className={`flex size-8 flex-none items-center justify-center rounded-lg border ${stehen ? KNOPF_AN : KNOPF_AUS}`}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="transition-transform duration-200" style={gedreht(stehen)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="4.2" r="2.2" fill="currentColor" stroke="none" /><path d="M12 8v7M12 15l-3 6.5M12 15l3 6.5M7 11.5l5-2.5 5 2.5" />
              </svg>
            </button>
          )}
          {/* zu zweit als Zeichen im Bild statt des Links darunter (Michael, 2026-11-15: «Statt unten einen Link … ein weiteres Icon im Bild unten
              rechts … Das Icon soll zwei Figuren abbilden»): öffnet die Wahl unter dem Modell, im Vollbild verlässt es dieses dafür */}
          <button type="button" aria-pressed={!!raum || zuZweitOffen}
                  onClick={() => {
                    if (!raum) setZuZweitOffen((x) => !x)
                    if (voll) setVoll(false)
                    window.setTimeout(() => zweitTafelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120)
                  }}
                  aria-label={raum ? tr('Zu zweit: Raum {raum}', { raum }) : tr('Zu zweit im selben Modell')} title={raum ? tr('Zu zweit: Raum {raum}', { raum }) : tr('Zu zweit im selben Modell')}
                  className={`flex size-8 flex-none items-center justify-center rounded-lg border ${raum || zuZweitOffen ? KNOPF_AN : KNOPF_AUS}`}>
            {/* zwei Handys mit Pfeilen hin und her (Michael, 2026-11-15: zwei Figuren waren neben «Menschen» und der Augenhöhe schwer zu erkennen) */}
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="transition-transform duration-200" style={gedreht(!!raum || zuZweitOffen)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1.8" y="4" width="6.4" height="16" rx="1.4" /><rect x="15.8" y="4" width="6.4" height="16" rx="1.4" />
              <path d="M4.2 17h1.6M18.2 17h1.6" />
              <path d="M10.2 9.5h3.6M12.4 8l1.4 1.5-1.4 1.5M13.8 14.5h-3.6M11.6 13l-1.4 1.5 1.4 1.5" />
            </svg>
          </button>
          {/* Ton aus und an (Michael, 2026-11-11: «In allen Formaten soll man den Ton abstellen können»): Lautsprecher wie beim Zuggeräusch,
              mit Schallwellen an, mit Kreuz aus */}
          <button type="button" onClick={() => stummSetzen(!stumm)} aria-pressed={stumm}
                  aria-label={stumm ? tr('Ton ist aus, einschalten') : tr('Ton ausschalten')} title={stumm ? tr('Ton einschalten') : tr('Ton ausschalten')}
                  className={`flex size-8 flex-none items-center justify-center rounded-lg border ${stumm ? KNOPF_AN : KNOPF_AUS}`}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="transition-transform duration-200" style={gedreht(stumm)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
              {stumm ? <path d="M15.5 9.5l5 5m0-5l-5 5" /> : <><path d="M15.5 9a4 4 0 0 1 0 6" /><path d="M18 6.5a7.5 7.5 0 0 1 0 11" /></>}
            </svg>
          </button>
          {xrDa && <button type="button" onClick={inBrille} aria-label={tr('Mit VR-Brille (XR)')} title={tr('Mit VR-Brille')}
                  // wie die Knöpfe daneben, nicht mehr rot (Michael, 2026-10-26: «nicht mehr Rot sondern harmonisch wie die anderen Icons»)
                  className={`flex size-8 flex-none items-center justify-center rounded-lg border text-xs font-bold ${KNOPF_AUS}`}>
            XR
          </button>}
          {!voll && <VollbildKnopf voll={voll} umschalten={() => setVoll(!voll)} />}
        </div>
        {/* die Uhr oben rechts ist weg (Michael, 2026-11-13, Bildschirmfoto mit durchgestrichener Uhr, «Überall weg»; vorher seit 2026-11-07); Datum,
            Uhrzeit und «Jetzt» stehen unter dem Modell. Das Suchfeld oben links statt unten in der Reihe (Michael, 2026-11-13: Pfeil vom Suchfeld nach oben
            links, «Suchfeld nach oben links») */}
        {zusatz && zusatz.ortschaften.length > 0 && (
          <div className={'absolute left-2 top-2 z-10 flex max-w-[calc(100%-5.5rem)] ' + (desktop ? 'items-center gap-3' : 'flex-col items-start gap-0.5')}
               style={desktop ? { zoom: DESKTOP_KNOPF_MASS } : undefined}>
            <OrtSuche zusatz={zusatz} waehlen={ortWaehlen} />
            <div ref={zeitTafelRef} className="relative">
              <SzenenUhr versatzMs={versatzMs} offen={zeitOffen} umschalten={() => setZeitOffen((x) => !x)} />
              {zeitOffen && (
                <div className="absolute left-0 top-full z-20 mt-1 w-64 max-w-[calc(100vw-6.5rem)] rounded-lg bg-white/95 p-2 text-sm shadow-lg dark:bg-sbb-charcoal/95">
                  <div className="flex items-center gap-2">
                    <input type="date" value={tag} onChange={(e) => { if (e.target.value) zeitSetzen(e.target.value, minuten) }} aria-label={tr('Datum')}
                           className="min-w-0 flex-1 rounded-lg border border-sbb-cloud bg-white px-1.5 py-1 dark:border-sbb-iron dark:bg-sbb-midnight" />
                    <button type="button" onClick={() => zeitSchieben('jetzt', 0)} aria-pressed={jetztAn}
                            className={'flex-none rounded-lg border px-2.5 py-1.5 text-xs font-bold ' + (jetztAn ? 'border-sbb-anthracite bg-sbb-anthracite text-white'
                              : 'border-sbb-cloud bg-white dark:border-sbb-iron dark:bg-sbb-midnight')}>{tr('Jetzt')}</button>
                  </div>
                  <label className="mt-2 flex items-center gap-2">
                    <span className="sr-only">{tr('Uhrzeit')}</span>
                    <input type="range" min={0} max={1439} step={1} value={minuten} onChange={(e) => zeitSetzen(tag, Number(e.target.value))}
                           className="min-w-0 flex-1 accent-sbb-red" />
                    <span className="w-10 flex-none font-bold tabular-nums">{uhrzeit(minuten)}</span>
                  </label>
                  {fahrplanTage && (tag < fahrplanTage.von || tag > fahrplanTage.bis) && (
                    <p className="mt-1 text-xs">{tr('Für diesen Tag gibt es keinen Fahrplan: geladen ist der {von} bis {bis}.', { von: datumKurz(fahrplanTage.von), bis: datumKurz(fahrplanTage.bis) })}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
        {/* Zeichnen zu zweit: nur wer führt, links im Bild (Michael, 2026-11-16) */}
        {fuehrend && !inDerBrille && (
          <div className="absolute left-2 top-1/2 z-10 flex -translate-y-1/2 flex-col items-start gap-2" style={desktop ? { zoom: DESKTOP_KNOPF_MASS } : undefined}>
            {([['punkt', 'Stecknadel setzen', <><path d="M12 21s-6-6.2-6-11a6 6 0 0 1 12 0c0 4.8-6 11-6 11z" /><circle cx="12" cy="10" r="2.2" /></>],
               ['linie', 'Linie zeichnen', <><path d="M4 18l5-7 5 4 6-9" /><circle cx="4" cy="18" r="1.4" fill="currentColor" /><circle cx="20" cy="6" r="1.4" fill="currentColor" /></>],
               ['flaeche', 'Fläche zeichnen', <path d="M5 7l8-3 7 6-3 9-11-2z" fill="currentColor" fillOpacity="0.25" />]] as Array<[Zeichnung['art'], string, ReactNode]>).map(([art, name, zeichen]) => {
              const an = werkzeug === art
              return (
                <button key={art} type="button" aria-pressed={an} aria-label={tr(name)} title={tr(name)}
                        onClick={() => { knopfTon(!an); zeichnenFertig(); setWerkzeug(an ? null : art) }}
                        className={`flex size-8 items-center justify-center rounded-lg border ${an ? KNOPF_AN : KNOPF_AUS}`}>
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" style={gedreht(an)}>{zeichen}</svg>
                </button>
              )
            })}
            <button type="button" aria-label={tr('Alle Zeichnungen löschen')} title={tr('Alle Zeichnungen löschen')} disabled={!zeichnungen.length && !entwurf.length}
                    onClick={() => { knopfTon(true); setZeichnungen([]); setEntwurf([]) }}
                    className={`flex size-8 items-center justify-center rounded-lg border disabled:opacity-40 ${KNOPF_AUS}`}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13M10.5 11v6M13.5 11v6" />
              </svg>
            </button>
            {werkzeug === 'punkt' && (
              <input value={nadelText} onChange={(e) => setNadelText(e.target.value)} maxLength={ZEICHNEN_TEXT_LAENGE} placeholder={tr('Wort (sonst Nummer)')}
                     aria-label={tr('Wort für die nächste Stecknadel')} className="w-36 rounded-lg border border-sbb-cloud bg-white/90 px-2 py-1 text-xs dark:border-sbb-iron dark:bg-sbb-midnight/90" />
            )}
            {(werkzeug === 'linie' || werkzeug === 'flaeche') && (
              <p className="max-w-36 rounded bg-white/85 px-1.5 py-0.5 text-[11px] leading-tight text-sbb-black dark:bg-sbb-midnight/85 dark:text-sbb-white">
                {werkzeug === 'linie' ? tr('Ins Gelände tippen, Punkt für Punkt') : tr('Ecke für Ecke tippen, ein Tipp auf den ersten Punkt schliesst')}
              </p>
            )}
            {entwurf.length > 0 && (
              <div className="flex gap-2">
                <button type="button" onClick={() => setEntwurf((x) => x.slice(0, -1))} aria-label={tr('Letzten Punkt zurück')} title={tr('Letzten Punkt zurück')}
                        className={`flex size-8 items-center justify-center rounded-lg border ${KNOPF_AUS}`}>↶</button>
                <button type="button" onClick={zeichnenFertig} disabled={entwurf.length < (werkzeug === 'flaeche' ? 3 : 2)}
                        className={`rounded-lg border px-2 text-xs font-bold disabled:opacity-40 ${KNOPF_AUS}`}>{tr('Fertig')}</button>
              </div>
            )}
          </div>
        )}
        {/* im Vollbild ein Kreuz oben rechts in der Ecke statt «Schliessen» unten (Michael, 2026-11-07: «Lieber ein passendes Schliessen-Icon an
            der Ecke»; unten legt Chrome auf Android seinen Hinweis zum Beenden darüber) */}
        {voll && (
          <button type="button" onClick={() => setVoll(false)} aria-label={tr('Vollbild schliessen')} title={tr('Vollbild schliessen')}
                  className="absolute right-2 top-2 z-10 flex size-10 items-center justify-center rounded-lg border border-sbb-cloud bg-white/90 text-sbb-black shadow-sm hover:border-sbb-black dark:border-sbb-iron dark:bg-sbb-midnight/90 dark:text-sbb-white">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}
        {brilleHinweis && (
          <p role="status" className="absolute inset-x-2 top-12 rounded-lg bg-white/95 p-2 text-xs font-medium dark:bg-sbb-midnight/95">{brilleHinweis}</p>
        )}
        {meldung && (
          <button type="button" onClick={() => setMeldung(null)} role="status"
                  className="absolute inset-x-2 top-12 rounded-lg bg-white/95 p-3 text-left text-sm font-medium shadow-lg dark:bg-sbb-charcoal/95 md:left-auto md:w-96">
            {meldung}
          </button>
        )}
        {wahl && stufe !== 'nah' && (
          // oben links, unten lag er auf dem Handy oft unter dem Bildschirmrand (Michael, 2026-10-24: «Der Eintauchen
          // Button müsste oben sein sonst sieht man ihn nicht»); nur der Knopf, ohne Orte im Feld und «Andere Wahl» (Michael,
          // 2026-10-24: «Hier braucht es nur den Eintauchen-Button»), ein anderes Feld wählt ein Tipp ins Modell; auf dem Tablet unten
          // links und 1,5-mal so gross (Michael, 2026-10-29: «auf dem Tablet … unten links sein. Und noch 150% größer»)
          <button type="button" onClick={() => void eintauchen()} disabled={laedt}
                  // so gross wie «Fahren» im Kopf (Michael, 2026-10-25: «gleiche Grösse wie der Button Fahren»)
                  className={'absolute rounded-lg bg-sbb-red font-bold text-white shadow-lg hover:bg-sbb-red125 disabled:opacity-50 ' + (tablet
                    ? 'left-2 bottom-2 px-[18px] py-[9px] text-2xl' : desktop ? 'right-2 bottom-[60px] px-3 py-1.5 text-base'
                      : 'left-2 top-[4.25rem] px-3 py-1.5 text-base max-[359px]:text-[14px]')}>
            {laedt ? tr('Wird geladen …') : tr('Eintauchen')}
          </button>
        )}
      </div>
      {/* die Stufen als Knöpfe mit der Seitenlänge in km, die Schweiz als grober Umriss, die jetzige dunkel, ohne Namen darunter (Michael, 2026-11-14:
          «Die Stufung unten auch mit Icons machen und mit Zahlen beschriften»; 2026-11-15: «Statt CH einen ganz groben Umriss der Schweiz … bei allen
          Zahlen KM dahinter … braucht es … 16 Kilometer Region um Thun nicht mehr»); der Name steht im title */}
      <nav aria-label={tr('Stufe')} className="mt-2 flex flex-wrap items-center gap-1 text-sm">
        {([['schweiz', '', 'Schweiz', true], ['gross', '128 km', '128 km', !!gelaende.gross], ['mittel', '64 km', '64 km', !!gelaende.mittel],
           ['region', '16 km', '16 km', !!gelaende.region], ['ort', '4 km', '4 km', (stufe === 'ort' || stufe === 'nah') && !!gelaende.ort],
           ['nah', '1 km', '1 km', stufe === 'nah' && !!gelaende.nah]] as Array<[Stufe, string, string, boolean]>).map(([s, zahl, kurz, daVorher]) => {
          let da = daVorher
          const jetzt = stufe === s
          // tiefer als jetzt: hinein um den Zug oder die Mitte des Blicks (seit 2026-12-08), nicht in der Brille
          const tiefer = STUFEN.indexOf(s) > STUFEN.indexOf(stufe)
          if (tiefer) da = !laedt && !inDerBrille
          // mit angesetzten Stücken (+) die ganze Grösse dazu, wie vorher in Klammern hinter dem Namen
          const name = (stufenName(s) ?? tr(kurz)) + (jetzt && groesse ? ` (${groesse})` : '')
          return (
            <button key={s} type="button" disabled={!da || jetzt} onClick={() => stufeKnopf(s)} aria-current={jetzt ? 'step' : undefined}
                    aria-label={jetzt ? tr('{name}, jetzt', { name }) : da ? (tiefer ? tr('Hinein zu {name}', { name }) : tr('Zurück zu {name}', { name })) : tr('{name}, noch nicht gewählt', { name: tr(kurz) })} title={name}
                    className={`flex h-8 flex-none items-center justify-center whitespace-nowrap rounded-lg border text-xs font-bold ${s === 'schweiz' ? 'w-9' : 'px-1.5'} ${jetzt
                      ? 'border-sbb-anthracite bg-sbb-anthracite text-white'
                      : 'border-sbb-cloud bg-white text-sbb-black dark:border-sbb-iron dark:bg-sbb-midnight dark:text-sbb-white'} ${!da ? 'opacity-40' : ''}`}>
              {s === 'schweiz' ? (
                // grober Umriss der Schweiz als Linie, nach Michaels Vorlage (2026-11-18: «Bitte das für den Button ganze Schweiz verwenden»), nicht aus den Daten
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="miter">
                  <path d="M14.5 5.4L13.1 5.9L12.8 6.6L12.4 7.1L9.7 7.1L8.4 8.0L8.0 7.7L6.6 7.6L5.8 8.8L6.1 9.2L5.1 10.4L4.0 11.3L3.9 12.3L2.7 13.4L2.0 14.9L2.1 15.3L1.5 15.9L1.5 16.7L2.7 16.7L3.2 15.9L3.6 15.5L4.3 15.1L5.0 15.2L5.4 15.6L5.5 16.9L6.4 17.8L6.6 18.3L8.4 17.8L10.3 17.9L11.2 17.0L11.2 16.1L12.1 15.1L12.4 15.0L12.8 15.5L12.9 16.2L14.1 17.3L14.2 18.0L14.9 18.6L15.5 18.3L15.5 17.3L16.5 15.5L16.9 15.1L17.2 15.1L17.9 15.9L19.4 15.6L20.1 15.6L20.4 14.7L20.8 14.3L22.3 14.3L22.5 14.1L22.2 13.4L22.5 11.6L21.8 11.2L20.4 12.2L20.0 12.0L19.3 11.1L18.2 10.9L17.8 10.5L17.8 9.8L18.6 9.1L19.1 8.1L17.9 6.7L15.8 6.5L15.2 5.7Z" />
                </svg>
              ) : zahl}
            </button>
          )
        })}
      </nav>
      {/* die Tafel mit Messung, Prognose und Verlauf des Winds ist weg (Michael, 2026-11-10: «Diesen Bereich würde ich der Übersicht halber
          weglassen. Evtl was im Infotext erwähnen»); was sie erklärte, steht unter «Wetter: Wind und Niederschlag» */}
      {/* Datum, «Jetzt» und Regler seit 2026-11-18 nicht mehr unter dem Modell, sondern beim Tipp auf Datum und Uhrzeit oben im Bild (Michael: «Dafür
          unterhalb der Karte nicht mehr?») */}
      {/* der Satz zum Stand der Sonne ist weg (Michael, 2026-11-13, durchgestrichen); nur ausserhalb der Tage des Fahrplans ein Hinweis, wie vorher bei der Uhr */}
      {fahrplanTage && (tag < fahrplanTage.von || tag > fahrplanTage.bis) && (
        <p className="mt-1 text-sm">{tr('Für diesen Tag gibt es keinen Fahrplan: geladen ist der {von} bis {bis}.', { von: datumKurz(fahrplanTage.von), bis: datumKurz(fahrplanTage.bis) })}</p>
      )}
      {hinweis && <p className="mt-2 text-sm font-bold">{hinweis}</p>}
      {/* zu zweit (Michael, 2026-11-10, Vorschlag 13): Raum eröffnen oder mit dem Code beitreten, wer eröffnet, führt */}
      <div ref={zweitTafelRef} className="mt-2 text-sm">
        {raum ? (
          <div className="flex flex-wrap items-center gap-2">
            <span>{tr('Zu zweit: Raum')} <b className="tabular-nums tracking-wider">{raum}</b>, {tr('{n} im Raum', { n: andere.length + 1 })}, {fuehreSeit !== null ? tr('du führst') : fuehrer ? tr('du folgst') : tr('niemand führt')}.</span>
            {fuehrer && (
              <button type="button" onClick={() => setBlickFolgen((x) => !x)} aria-pressed={blickFolgen}
                      className={'rounded-lg border px-2.5 py-1 font-bold ' + (blickFolgen ? 'border-sbb-anthracite bg-sbb-anthracite text-white' : 'border-sbb-cloud bg-white dark:border-sbb-iron dark:bg-sbb-midnight')}>{tr('Blick folgen')}</button>
            )}
            {fuehreSeit === null && (
              <button type="button" onClick={() => setFuehreSeit(Date.now())} className="rounded-lg border border-sbb-cloud bg-white px-2.5 py-1 font-bold dark:border-sbb-iron dark:bg-sbb-midnight">{tr('Führen')}</button>
            )}
            <button type="button" onClick={() => { void navigator.clipboard?.writeText(raumLink).catch(() => {}) }}
                    className="rounded-lg border border-sbb-cloud bg-white px-2.5 py-1 font-bold dark:border-sbb-iron dark:bg-sbb-midnight">{tr('Link kopieren')}</button>
            <button type="button" onClick={() => { setRaum(null); setFuehreSeit(null) }}
                    className="rounded-lg border border-sbb-cloud bg-white px-2.5 py-1 font-bold dark:border-sbb-iron dark:bg-sbb-midnight">{tr('Verlassen')}</button>
            {raumWeg && <span className="font-bold text-sbb-red">{raumWeg}</span>}
            {!raumWeg && !raumVerbunden && <span className="text-sbb-metal">{tr('Keine Verbindung zur Vermittlung, es wird weiter versucht.')}</span>}
            {/* der Link als QR-Code zum Scannen mit dem anderen Gerät (Michael, 2026-11-15: «dass man hier einen QR-Code scannen kann»), auf dem Gerät gerechnet */}
            <div className="basis-full">
              <QrCode text={raumLink} className="max-w-44" />
              <p className="mt-1 text-center text-sbb-metal dark:text-sbb-storm">{tr('Mit der Kamera des anderen Geräts scannen, oder dort unter «Zu zweit» den Code {code} eingeben.', { code: raum })}</p>
            </div>
          </div>
        ) : zuZweitOffen ? (
          <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => {
            e.preventDefault()
            const c = raumCode.trim().toUpperCase()
            if (/^[A-Z]{4}$/.test(c)) { setRaum(c); setFuehreSeit(null); setRaumFehler(null) } else setRaumFehler(tr('Der Code hat vier Buchstaben.'))
          }}>
            <button type="button" onClick={() => { setRaumFehler(null); void raumEroeffnen().then((r) => { setRaum(r); setFuehreSeit(Date.now()) }).catch((x) => setRaumFehler((x as Error).message)) }}
                    className={EINTAUCHEN_KNOPF + ' !text-sm'}>{tr('Raum eröffnen')}</button>
            <span>{tr('oder')}</span>
            <input value={raumCode} onChange={(e) => setRaumCode(e.target.value)} maxLength={4} placeholder={tr('Code')} aria-label={tr('Code des Raums')}
                   className="w-20 rounded-lg border border-sbb-cloud bg-white px-2 py-1 uppercase tracking-wider dark:border-sbb-iron dark:bg-sbb-midnight" />
            <button type="submit" className="rounded-lg border border-sbb-cloud bg-white px-2.5 py-1 font-bold dark:border-sbb-iron dark:bg-sbb-midnight">{tr('Beitreten')}</button>
            <button type="button" onClick={() => setZuZweitOffen(false)} className="underline underline-offset-2">{tr('Abbrechen')}</button>
            {raumFehler && <span className="w-full font-bold text-sbb-red">{raumFehler}</span>}
          </form>
        ) : null}
      </div>
      {/* gemerkte Ansichten (Michael, 2026-11-12): merken mit Namen, öffnen, als Link teilen, umbenennen, ordnen, nach links wischen oder × löscht */}
      <div className="mt-2 text-sm">
        {/* Titel wie «Gemerkte Fahrten» bei Mitfahren (Michael, 2026-11-15, Bildschirmfotos beider Listen) */}
        {ansichten.length > 0 && <h2 className="mt-6 text-lg font-bold">{tr('Favoriten')}</h2>}
        {/* wie die Probefahrten (Michael, 2026-11-15: «Favoriten Perspektiven soll man gleich wie andere Elemente auf Taktland löschen können (schieben).
            Mit Icons soll man sie bearbeiten und Teilen können. Reihenfolge auch editierbar machen»): wischen oder × löscht mit «Rückgängig», Stift benennt um,
            Teilen-Zeichen teilt den Link, «Reihenfolge ändern» mit ↑ und ↓ */}
        {ansichtWeg && (
          <div role="status" className="kachel mt-2 flex items-center justify-between gap-3 py-1 pl-4 pr-1">
            <span className="min-w-0">{tr('{name} entfernt.', { name: ansichtWeg.a.name })}</span>
            <button type="button" onClick={() => { const w = ansichtWeg; setAnsichten((l) => [...l.slice(0, w.i), w.a, ...l.slice(w.i)]); setAnsichtWeg(null) }}
                    className="min-h-11 shrink-0 rounded-lg px-3 font-bold text-sbb-red hover:bg-sbb-silver dark:hover:bg-sbb-iron">{tr('Rückgängig')}</button>
          </div>
        )}
        {ansichten.length > 0 && (
          <ul className="mt-2 space-y-2" aria-label={tr('Favoriten')}>
            {ansichten.map((a, i) => {
              // wie die Bahnhofsliste mit dem roten Stern (Michael, 2026-11-15), die Knöpfe so gross wie die Symbole in der Karte
              // eine Zeile wie «Gemerkte Fahrten» bei Mitfahren, der Stern rechts (Michael, 2026-11-15: «Kannst du den Stern auch rechts platzieren analog
              // Mitfahren? Graue Felder gleich hoch wie bei Mitfahren?»)
              const kopf = (
                <span className="flex min-w-0 flex-1 items-baseline gap-2">
                  <span className="max-w-[75%] shrink-0 truncate font-medium text-sbb-black dark:text-sbb-white">{a.name}</span>
                  <span className="min-w-0 truncate text-sm text-sbb-metal dark:text-sbb-storm">{tr(STUFE_NAME[a.stufe])}{a.zeit !== null ? tr(', Zeitreise') : ''}</span>
                </span>
              )
              const SEITE = `flex size-8 flex-none items-center justify-center rounded-lg border disabled:opacity-40 disabled:shadow-none ${KNOPF_AUS}`
              if (ansichtOrdnen) return (
                <li key={`${i}-${a.name}`} className="kachel flex min-h-12 items-center gap-2 py-1 pl-3 pr-2 text-base">
                  {kopf}
                  {([[-1, '↑', 'nach oben'], [1, '↓', 'nach unten']] as const).map(([r, z, w]) => (
                    <button key={r} type="button" aria-label={tr('Ansicht {name} {w}', { name: a.name, w: tr(w) })} title={r < 0 ? tr('Nach oben') : tr('Nach unten')}
                            disabled={i + r < 0 || i + r >= ansichten.length}
                            onClick={() => setAnsichten((l) => { const n = [...l]; [n[i], n[i + r]] = [n[i + r], n[i]]; return n })}
                            className={SEITE + ' text-lg leading-none'}>{z}</button>
                  ))}
                </li>
              )
              if (ansichtUmbenennen?.i === i) return (
                <li key={`${i}-${a.name}`} className="kachel">
                  <form className="flex items-center gap-2 px-2 py-2" onSubmit={(e) => {
                    e.preventDefault()
                    const name = ansichtUmbenennen.name.trim() || a.name
                    setAnsichten((l) => l.map((x, j) => j === i ? { ...x, name } : x))
                    setAnsichtUmbenennen(null)
                  }}>
                    <input value={ansichtUmbenennen.name} onChange={(e) => setAnsichtUmbenennen({ i, name: e.target.value })} maxLength={80} autoFocus
                           aria-label={tr('Neuer Name der Ansicht')}
                           className="min-w-0 flex-1 rounded-lg border border-sbb-cloud bg-white px-2 py-1.5 dark:border-sbb-iron dark:bg-sbb-midnight" />
                    <button type="submit" className={EINTAUCHEN_KNOPF + ' !text-sm'}>{tr('Speichern')}</button>
                    <button type="button" onClick={() => setAnsichtUmbenennen(null)} className="underline underline-offset-2">{tr('Abbrechen')}</button>
                  </form>
                </li>
              )
              const weg = () => { setAnsichtWeg({ a, i }); setAnsichten((l) => l.filter((_, j) => j !== i)) }
              return (
                <li key={`${i}-${a.name}`} className="kachel overflow-hidden text-base">
                  <Wischen frage={tr('Ansicht {name} löschen?', { name: a.name })} loeschen={weg}>
                    <div className="flex items-stretch">
                      <div className="flex min-w-0 flex-1 items-center gap-2 pr-2">
                      <button type="button" onClick={() => ansichtOeffnenRef.current(a)}
                              className="kachel-link flex min-w-0 flex-1 items-center py-3 pl-3 pr-1 text-left">
                        {kopf}
                      </button>
                      <button type="button" onClick={() => setAnsichtUmbenennen({ i, name: a.name })} aria-label={tr('Ansicht {name} umbenennen', { name: a.name })}
                              title={tr('Umbenennen')} className={SEITE}>
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
                          <path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" />
                        </svg>
                      </button>
                      <button type="button" onClick={() => void ansichtTeilen(a, i)} aria-label={tr('Link zur Ansicht {name} teilen', { name: a.name })}
                              title={geteilt === i ? tr('Link kopiert') : tr('Link teilen')} className={SEITE + (geteilt === i ? ' !text-sbb-red' : '')}>
                        {geteilt === i
                          ? <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
                          : <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                              <circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" />
                              <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
                            </svg>}
                      </button>
                      </div>
                      {/* der Stern rechts wie bei Mitfahren: ein Tipp nimmt die Ansicht aus der Liste, «Rückgängig» holt sie zurück */}
                      <button type="button" onClick={weg} aria-pressed aria-label={tr('Ansicht {name} nicht mehr merken', { name: a.name })} title={tr('Nicht mehr merken')}
                              className="flex shrink-0 items-center border-l border-sbb-cloud px-3 hover:bg-sbb-milk dark:border-sbb-iron dark:hover:bg-sbb-charcoal">
                        <Stern voll />
                      </button>
                    </div>
                  </Wischen>
                </li>
              )
            })}
          </ul>
        )}
        {/* «Reihenfolge ändern» unter der Liste, der Titel steht allein wie «Gemerkte Fahrten» bei Mitfahren (Michael, 2026-11-15, Bildschirmfotos beider Listen) */}
        {ansichten.length > 1 && (
          <div className="flex justify-end">
            <button type="button" onClick={() => { setAnsichtOrdnen((o) => !o); setAnsichtUmbenennen(null) }}
                    className="min-h-11 rounded-lg px-3 text-sm font-medium hover:bg-sbb-silver dark:hover:bg-sbb-iron">
              {ansichtOrdnen ? tr('Fertig') : tr('Reihenfolge ändern')}</button>
          </div>
        )}
      </div>
      {scheiben && (
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-sbb-metal dark:text-sbb-storm" aria-label={tr('Höhenlinien')}>
          {HOEHEN_STUFEN.map(([z, farbe, name]) => (
            <span key={z} className="inline-flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: farbe }} />{z.toLocaleString(zahlOrt())} m ({tr(name)})
            </span>
          ))}
        </p>
      )}
      {wandern && !grob(stufe) && (
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-sbb-metal dark:text-sbb-storm" aria-label={tr('Wanderwege')}>
          {WANDER_NAMEN.map(([a, name]) => (
            <span key={a} className="inline-flex items-center gap-1">
              <span className="inline-block h-1 w-4 rounded-sm" style={{ background: WANDER_FARBEN[a] }} />{tr(name)}
            </span>
          ))}
        </p>
      )}
      {anker && (sprache() === 'en' ? <QuellenEn anker={anker} seenHier={seenHier} stufe={stufe} umweltHier={umweltHier} umweltGanzDa={umweltGanzDa} /> : (
        <details className="klapp mt-1 text-xs text-sbb-metal dark:text-sbb-storm">
          <summary className="flex min-h-9 cursor-pointer items-center underline underline-offset-2">Modell, nicht massstäblich: Quellen</summary>
          <p className="mt-1">Gelände: {anker.quellen[0]}. Luftbild: {anker.quellen[1]}. {seenHier.length
            ? `Seegrund: swissBATHY3D (swisstopo), auf 25 m gemittelt, hier ${seenHier.join(', ')}, nur im Schnitt der Wände; die Oberfläche ist das Gelände mit dem Luftbild. `
            : 'Seegrund: in diesem Ausschnitt keiner gemessen (swissBATHY3D kennt 22 Seen), Seen zeigen hier nur ihre Oberfläche. '}{stufe !== 'schweiz'
            ? 'Lockergestein in den Wänden bis auf den Fels: swissBEDROCK (swisstopo), Felsoberfläche auf 50 m gemittelt. ' : ''}Orte der Landeskarte 1:1 Million (swisstopo), ein Feld benannt nach dem grössten nach der Einwohnerzahl seiner Gemeinde (swissBOUNDARIES3D, swisstopo),
            Gipfel (swisstopo), Seen aus swissTLMRegio (swisstopo), Kantone und in der ganzen Schweiz der Umriss des Landes (BFS). Ortschaften auf den Masten: swissTLMRegio (swisstopo),
            die grösseren zuerst nach der Objektart der Quelle, mit Abstand zueinander; Auswahl und Mast gewählt. Ein Feld ist ein Quadrat, keine Region und kein Tal:
            deren Grenzen stehen in keiner unserer Quellen. Wanderwege: swissTLM3D (swisstopo), alle Wege, die dort als Wanderweg,
            Bergwanderweg oder Alpinwanderweg eingetragen sind, ohne die Stücke in Tunneln, auf das Gelände des Modells gelegt; die Farben
            folgen den Wegweisern. Wind: die letzte Messung der nächsten Station von MeteoSchweiz mit Windmessung (SwissMetNet) und ihre
            lokale Prognose (stündlich, bis 8 Tage); immer vier Windhosen, fest in der Mitte der vier Viertel des Modells, jede mit dem Wind der Station, die ihr am nächsten liegt (nicht an der Station), darüber Mittelwind und Böen in km/h, darüber die Temperatur; zur Zeit der Szene: früher gemessen (heute alle 10 Minuten, frühere Tage seit dem 1. Januar je Stunde), später die Prognose; gezeichnet und viel grösser als in Wirklichkeit, ganz gestreckt ab 28 km/h. Sonne und Schatten: der Stand der Sonne über der Mitte des Modells, gerechnet nach den Näherungen
            des Astronomical Almanac auf etwa ein Zehntelgrad, ohne die Brechung der Luft am Horizont; Schatten wirft nur das Gelände im
            Modell, Berge ausserhalb nicht, Wolken und Dunst fehlen. Sterne: alle bis zur Helligkeit 6 aus dem Hipparcos-Katalog der ESA,
            aufbereitet von d3-celestial (Olaf Frohn, BSD-Lizenz), ihr Ort am Himmel gerechnet, ohne die Bewegung der Erdachse seit 2000
            (etwa ein Drittel Grad), ohne Planeten; der Mond mit seiner Phase gerechnet nach einer kurzen Näherung seiner Bahn (auf etwa ein Grad,
            ohne Parallaxe), grösser gezeichnet als am Himmel, seine Flecken erfunden; Farbe nach dem Farbindex, Grösse und Helligkeit der Punkte und die Farben
            des Himmels in der Dämmerung gewählt. Die Höhenlinien liegen auf 1'000, 2'000, 3'000 und 4'000 m über Meer, wo das
            Gelände so hoch reicht; ihre Farben sind gewählt.{umweltHier && <> Gebäude: swissBUILDINGS3D 3.0 (swisstopo), Dächer in der
            Farbe des Luftbilds, Wände je Gebäude in einem von acht Putztönen (in keiner Quelle); Fenster und ihr Licht in der Nacht gezeichnet, die
            Fenster je Gebäude in eigener Art (Raster, Grösse, Tönung) und der Anteil, der zu jeder Stunde brennt (abends knapp ein Fünftel, nachts um 3 Uhr wenige), sind Annahmen. Bäume: swissTLM3D (swisstopo), Einzelbäume wie in der Quelle, Wald mit
            gezeichneten Bäumen gefüllt; Abstand, Höhe und Form in keiner Quelle; Laub- oder Nadelbaum nach dem Waldmischungsgrad LFI (BAFU), wo er fehlt bis 800 m über Meer
            im Wald 40 % Nadelbäume, ab 1'500 m nur Nadelbäume, dazwischen steigend, eine Annahme nach den Höhenstufen, nicht gemessen; bei sehr vielen Bäumen wird der gezeichnete Wald lichter. {umweltGanzDa ? 'In der ganzen Schweiz (daten.taktland.ch).' : 'Vorerst nur um Köniz und um den Gantrisch.'}</>}</p>
        </details>
      ))}
      </>)}
      {/* kein Einstiegstext mehr, die Anleitung sagt es (Michael, 2026-11-15: «Diesen Text braucht es wohl nicht wenn es eine Anleitung gibt oder?») */}
      {/* die Anleitung unter dem Modell, je Thema auf- und zuklappbar wie bei Taktland (Michael, 2026-10-24: «Einleitungstext streichen
          und Karte nach oben direkt zum Auftaktbild schieben. Einleitungstext als Anleitung unter der Karte und jeweils kategorisieren») */}
      {ansicht !== 'wahl' && (sprache() === 'en' ? <AnleitungEn eigeneSeite={eigeneSeite} /> : <>
      <h2 className="mt-6 text-xl font-bold">Anleitung</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed">
        <Abschnitt titel="Wählen und eintauchen">
          <p>Die ganze Schweiz als Modell. Tippe auf ein Feld oder such einen Ort, eine Adresse, einen Gipfel oder See. Mit «Eintauchen» geht es in ein Gebiet von 128 km, dann von 64 km, dort in eine Region von 16 km, dann in ein Feld von 4 km und zuletzt in ein Stück von 1 km.
            Ein Doppeltipp auf ein Feld taucht gleich dort ein, mit der Maus ein zweiter Klick in den gewählten Kasten. Ein Tipp neben das Modell nimmt die Wahl zurück. Die Knöpfe unter dem Modell (der Umriss für die ganze Schweiz, dann 128 km bis 1 km Seitenlänge) führen zurück in eine Stufe, die man schon gewählt hat.</p>
        </Abschnitt>
        <Abschnitt titel="Drehen und zoomen">
          <p>Ziehen dreht, zwei Finger oder das Mausrad zoomen; am Computer fliegt im Feld von 1 km ein Doppelklick näher an die Stelle, ein Doppelklick in den Himmel wieder zurück. Der Lautsprecher unten rechts schaltet den Ton aus und wieder ein. Die Höhen sind echt, ohne Überhöhung. Der Knopf ganz rechts unten im Bild zeigt das
            Modell im Vollbild, das Kreuz oben rechts schliesst es.</p>
        </Abschnitt>
        {/* Michael, 2026-11-10: Vorschlag «Auf Augenhöhe stehen … und sich umschauen», gewählt mit «Icon mit Männchen», «alle Devices» */}
        <Abschnitt titel="Auf Augenhöhe">
          <p>In den Feldern von 4 km und 1 km stellt der Knopf mit dem Männchen einen auf das Gelände, 1,7 m über dem Boden, dort, wohin man gerade
            schaut. Ziehen dreht den Blick, ein Tipp ins Gelände stellt einen dorthin, am Computer gehen die Pfeiltasten oder W, A, S, D (mit der
            Umschalttaste schneller). In der Brille ohne Knopf: im Feld von 1 km zeigt der Strahl auf dem Gelände ein Männchen (nicht auf Wasser,
            Knöpfen, Zügen und Schiffen), ein Abzug stellt einen dorthin, im Modell in Originalgrösse. Dort zeigt ein Bogen, wohin man springt, ein
            Abzug springt; der Thumbstick geht und dreht; zum Himmel gezielt bringt ein Abzug zurück auf den Tisch. Die Höhe des Auges und das Tempo
            sind gewählt; aus der Nähe ist das Gelände so grob wie seine Daten (im Feld von 1 km auf 5 m, das Luftbild auf 50 cm).</p>
        </Abschnitt>
        <Abschnitt titel="Knöpfe">
          <p>Die Knöpfe am rechten Rand des Bilds schalten von oben nach unten Orte, Züge, Schiffe, Autos, Menschen, Wandern (Wanderwege), Höhenlinien, Gipfel, Wolken
            und Wetter ein und aus; ist ein Knopf dunkel mit weissem Zeichen, ist es an. Mit der Maus nennt ein Knopf seinen Namen. Am Anfang ist alles aus. Sonne und Schatten gelten immer, zur jetzigen Zeit oder zu der, die ein Tipp auf Datum und Uhrzeit oben links wählt. Gebäude und Bäume sind in den Feldern von 4 km und 1 km immer da, ohne Knopf. Was in einer Stufe nicht geht, bleibt blass an seinem Platz.
            In der Brille und in XR sitzen dieselben Knöpfe an den Wänden des Sockels. + und − in der Mitte
            einer Wand, unter dem Sockel, setzen dort ein Stück an oder nehmen eines weg (ab der Region). Plus geht immer: Ist das Modell so
            gross, wie das Gerät es halten kann, fällt gegenüber eine Reihe weg, und das Modell rückt weiter. Die Höhenlinien liegen auf 1'000, 2'000, 3'000 und
            4'000 m, ihre Zahl steht klein an der Wand.</p>
        </Abschnitt>
        {/* was an den Gebäuden echt und was gezeichnet ist (Michael, 2026-11-07: «Erkläre doch hier unter neuen bereich Gebäude was echt und was
            gezeichnet ist») */}
        <Abschnitt titel="Gebäude">
          <p>In den Feldern von 4 km und 1 km stehen immer die Gebäude der ganzen Schweiz.</p>
          <p className="mt-2"><b>Echt</b>, aus swissBUILDINGS3D 3.0 von swisstopo (je Kartenblatt die neueste Ausgabe): wo jedes Gebäude steht, sein
            Grundriss, seine Höhe und die Form des Dachs, so wie die Quelle sie als Dach- und Wandflächen beschreibt. Auf den Dächern liegt das
            Luftbild SWISSIMAGE von swisstopo, also das, was man von oben wirklich sieht. Weil es von oben aufgenommen ist, liegt das Dach im Bild bei
            hohen Gebäuden etwas daneben, und es zeigt den Stand der Aufnahme, nicht heute.</p>
          <p className="mt-2"><b>Gezeichnet</b>, weil es in keiner Quelle steht: die Farbe der Wände (je Gebäude einer von acht Putztönen, gewählt),
            die Fenster und Stockwerke (je Gebäude eine eigene Art: Raster, Grösse und Tönung der Fenster, bei manchen Schaufenster im Erdgeschoss; am Tag dunkle Scheiben, nachts zum Teil beleuchtet, wie viele, ist eine Annahme; runde Gebäude wie Tanks und Silos ohne Fenster, an der Form erkannt, darum auch ein runder Wohnturm; ebenso ohne Fenster, was das Gebäude- und Wohnungsregister des BFS als Industriegebäude, Silo oder Lager führt), die Körnung und die
            dunkleren Stellen am Boden und unter dem Dach. Die Wände reichen unten 2 m tiefer als in den Daten. Wo die Quelle Wände und Grundfläche, aber kein Dach darüber nennt, liegt dort ein flaches Dach auf der mittleren Höhe der Wände, damit das Haus nicht offen ist. Türen, Balkone, Vordächer und Fassaden, wie sie wirklich aussehen, zeigt das Modell nicht. Ebenso erfunden sind die Strassen- und
            Bahnhofslampen, die nachts leuchten; belegt ist nur, wo Strassen und Gleise liegen.</p>
        </Abschnitt>
        {/* eigener Abschnitt fürs Licht in der Nacht (Michael, 2026-11-08: «Hier noch die Erfundene Strasse und Bahnhofs Beleuchtung auflisten? Macht Sinn oder?») */}
        <Abschnitt titel="Licht in der Nacht">
          <p>Steht die Sonne unter dem Horizont, wird es im Modell Nacht. Dann leuchten in den Feldern von 4 km und 1 km
            Fenster, Strassen und Bahnhöfe, und die Züge fahren mit Licht. Im Feld von 16 km leuchten Strassen und Bahnhöfe schwach als grössere
            Flecken, ohne Masten. Oben links neben oder unter der Suche stehen Datum und Uhrzeit der Szene, nachts hell, am Tag dunkel geschrieben.</p>
          <p className="mt-2"><b>Echt</b> ist nur, wo das Licht steht: Strassen (swissTLM3D von swisstopo) in Siedlungen und Stadtzentren (swissTLMRegio), Gleise rund um
            die Bahnhöfe und die Gebäude selbst.</p>
          <p className="mt-2"><b>Erfunden</b>, weil keine Quelle Lampen kennt: die Strassenlampen alle 35 m, die Lampen an den Bahnhöfen alle 30 m bis 250 m um
            den Bahnhof, ihre Masten (8 m an Strassen, 10 m an Bahnhöfen, auch am Tag zu sehen), die Lichtflecken auf dem Boden, warm an Strassen, kühler
            an Bahnhöfen, und wie hell sie sind. Ebenso die beleuchteten Fenster (wie viele zu welcher Stunde brennen, ist eine Annahme, weit weg gemittelt),
            das Licht in den Zügen, ihre drei weissen Stirnlampen, die zwei roten Schlusslampen und die Lichtkegel vor der Lok. Unter Decken über den Gleisen
            stehen keine Lampen.</p>
        </Abschnitt>
        {/* Michael, 2026-11-09: «Wenn ich in der Stadt bin, möchte ich ein Stadtgeräusch hören … auf dem Land … saisonale Geräusche … ein Flussgeräusch» */}
        <Abschnitt titel="Geräusche">
          <p>In den Feldern von 4 km und 1 km hört man, wo man hinschaut (in der Brille: wo der Kopf über dem Modell ist), die Umgebung: in Siedlungen den
            Verkehr, ab und zu einen Bus, auf dem Land von Mai bis Oktober von 6 bis 20 Uhr bis auf 2'000 m Kühe und Kuhglocken, von März bis Oktober
            einen Traktor, nahe an einem Fluss sein Rauschen, mit «Züge» die Züge in der Nähe, an Seen ab 15 km² am Tag Möwen, überall ab und zu ein Flugzeug (ein Propellerflugzeug nur von 6 bis 20 Uhr), mit «Autos» jedes Auto, das nahe vorbeifährt, nahe an einer Kirche von 6 bis 22 Uhr die Glocken zur
            Viertelstunde (zur vollen Stunde mit den Stundenschlägen), mit «Züge» 5 Sekunden vor der Abfahrt laut Fahrplan ein Pfiff, wenn der Zug in
            der Nähe hält, mit «Schiffe» das Horn, wenn ein Schiff ablegt. Je näher man ist, desto lauter; aus der Ferne ist es still. Den Verkehr
            einer Stadt hört man weiter, auch im Feld von 16 km und noch gut einen Kilometer neben der Siedlung, leiser.</p>
          <p className="mt-2"><b>Echt</b> ist nur, wo Siedlungen, Flüsse und Kirchen liegen (swissTLMRegio von swisstopo), dazu die Jahres- und Tageszeit
            der Szene und wann Züge und Schiffe laut Fahrplan abfahren.</p>
          <p className="mt-2">Der Verkehr in der Stadt, die Kuhglocken und der Fluss sind <b>Aufnahmen</b> («Background traffic noise» von Froey_, «cowbells2» von
            einem gelöschten Konto und «Rapidly Flowing Water» von Osiruswaltz, alle freesound.org, CC0), nicht vom Ort, an dem man ist, und laufen als Schleife;
            ebenso die Möwen («ES Seagulls from Window 01» von se2001), das vorbeifahrende Auto («car9» von lndip), das Propellerflugzeug («Propeller plane» von Breviceps), der Helikopter («Helicopter Swirling» von Tiagorlp)
            und das Hupen, wenn «Autos» an ist («Beeping car horn from inside car» von misperpodcast, «car horn 1» von 3863, «Car Horn Honk 01» von
            Brett+Butter; alle freesound.org, CC0): ab und zu kurz, an Autobahnen öfter als auf anderen Strassen, und lang nur im Stau auf der Autobahn;
            wie oft und wie lang, ist gewählt. Der Pfiff vor der Abfahrt ist eine Aufnahme («Referee whistle blow, gymnasium» von SpliceSound,
            freesound.org, CC0), gekürzt; wann gepfiffen wird, ist gewählt, nicht wie am Bahnhof wirklich. Das Flugzeug und der rote Helikopter, die man dazu fliegen sieht, sind gezeichnet und erfunden.</p>
          <p className="mt-2"><b>Erfunden</b> sind alle anderen Geräusche: Sie sind im Programm erzeugt, keine Aufnahmen, und wie oft sie kommen, ist gewählt.
            Keine Quelle sagt, wo Kühe weiden, ein Traktor fährt oder gehupt wird, ob und wann eine Kirche läutet und wie ein Zug oder Schiff abfährt.</p>
        </Abschnitt>
        <Abschnitt titel="Züge">
          <p>«Züge» zeigt in der Region von 16 km jeden Zug als Punkt mit weissem Rand, grün nach Fahrplan oder pünktlich (orange ab 3 Minuten Verspätung laut Echtzeit, ein roter Ring, wo ein ausgefallener Zug laut Fahrplan wäre), in den Feldern von 4 km und 1 km jeden Zug dort, wo er jetzt laut Fahrplan ist: wie der Zug der Modellbahn von Taktland
            (Lok, vier Wagen, Steuerwagen, die Spitze karminrot) auf dem Gelände, in Fahrtrichtung. Am Halt steht er zwischen Ankunft und Abfahrt still, am
            Start- und Endbahnhof je 5 Minuten vor der Abfahrt und nach der Ankunft, eine Annahme: wie lange er dort wirklich steht,
            steht nicht im Fahrplan. Es ist der Fahrplan von opentransportdata.swiss, dazu die Echtzeit (GTFS-Realtime, ebenfalls von
            opentransportdata.swiss), wo eine Bahn sie meldet: die Verspätung an den Halten auf eine Zehntelminute genau und Züge, die
            ausfallen (sie verschwinden). Die Echtzeit kommt alle 30 Sekunden neu, etwas später als in Wirklichkeit; sie gilt nur, solange sie
            zur Fassung unseres Fahrplans passt (die Fahrtnummern wechseln montags und donnerstags), sonst und ohne Verbindung fahren die Züge
            nach Fahrplan. Wo der Zug zwischen zwei Halten ist, meldet niemand, das rechnen wir weiter selbst, darum kann er auf der Strecke
            eine halbe bis ganze Minute neben dem wirklichen liegen. Extrazüge, die nicht im Fahrplan stehen, fehlen, ebenso Baustellen nach
            dem Stand der Datei. Zwischen zwei Halten
            fährt der Zug auf dem kürzesten Weg im Netz, am Halt fährt er mit 0,5 m/s² an und bremst ebenso (stärker, wenn die Zeit laut Fahrplan
            nicht reicht); wie er wirklich beschleunigt und welchen Weg er bei mehreren nimmt, steht in keiner Quelle. Ein Tipp auf einen Zug (in der Brille Strahl und Abzug) zeigt über ihm ein Schild: Linie oder Gattung,
            Zugnummer, woher er kommt (sein erster Halt im Netz von Taktland laut Fahrplan; ein Zug aus dem Ausland kommt dann von der Grenze) und Ziel, dazu der Halt, an dem er steht, oder der nächste, mit den Zeiten und dem Gleis laut Fahrplan (die
            Buchstaben sind die Sektoren, wie sie der Fahrplan nennt) und darunter die Verspätung laut Echtzeit, «pünktlich» oder «keine Echtzeit gemeldet». Ein Tipp daneben blendet es aus. Der Knopf mit der Kamera im Schild lässt die Kamera mit dem Zug mitfahren: Sie rückt jeden Augenblick so weit, wie er fährt, Drehen und Zoomen um ihn gehen weiter; ein zweiter Tipp darauf oder ein anderer Zug beendet es, ebenso wenn er den Ausschnitt verlässt. Ein Tipp daneben schliesst nur das Schild, die Kamera fährt weiter mit; ein Tipp auf den Zug zeigt das Schild wieder. Manche Züge führt der Fahrplan unter zwei Nummern mit denselben Zeiten (gekoppelte Züge); wo beide gemeinsam fahren, zeigen wir nur einen, den mit Echtzeit, wenn sie nur für einen gemeldet ist. Der rote Knopf rechts im Schild führt in den Führerstand von Taktland: Der Zug fährt
            dort nach seinem Fahrplan ab jetzt, mit der echten Uhr, darum lässt sich das Tempo nicht ändern; auch das ist der Fahrplan, nicht live. Von 3dland.ch aus führt dort «Zurück zu 3D-Land» wieder hierher, in Taktland «Zurück zur Virtuellen Schweiz» dorthin, wo der Zug laut Fahrplan jetzt ist, in derselben Stufe und mit denselben Schaltern und demselben Ton wie beim Wechsel; die Kamera steht wieder im selben Winkel und Abstand zum Zug, bleibt dann stehen und schaut ihm nach, bis er aus dem Ausschnitt fährt oder man selbst dreht oder zoomt. Mit Verspätung laut Echtzeit kann der Zug dort fehlen, der Führerstand fährt nach Fahrplan. Gezeigt sind nur Halte an Bahnhöfen im Netz von Taktland. Ein Zug ist etwa 240 m lang
            gezeichnet, kein bestimmter Zugtyp, mit einzelnen Fenstern, aus der Ferne grösser, damit man ihn sieht; Länge und Gestalt stehen nicht im Fahrplan.
            Die Wagen hängen aneinander und folgen einer Linie, die nie steiler als 6° ist; steigt das Gelände oder die Gleisachse steiler, liegt der Zug dort etwas darüber oder darunter.</p>
        </Abschnitt>
        <Abschnitt titel="Schiffe">
          <p>«Schiffe» zeigt ab der Stufe 16 km jedes Kursschiff und jede Fähre dort, wo sie jetzt laut Fahrplan sind, auf dem Wasser in
            Fahrtrichtung. Zwischen zwei Ländten fährt ein Schiff gleichmässig auf den Kurslinien, wie sie swisstopo für die Landeskarte
            führt (swissTLMRegio), auf dem kürzesten Weg darauf; wie nah diese Linien dem wirklichen Kurs folgen, steht in keiner
            Quelle. Findet sich auf den Linien kein Weg zwischen zwei Ländten, fehlt das Schiff auf diesem Stück, statt quer übers Land zu
            fahren. An der Ländte steht es zwischen Ankunft und Abfahrt, am Anfang und am Ende je 5 Minuten, eine Annahme wie bei den
            Zügen. Es ist der Fahrplan von opentransportdata.swiss, nicht die wirkliche Lage: Verspätungen, Ausfälle und Extrafahrten
            fehlen. Ein Tipp auf ein Schiff zeigt Kursnummer, Ziel und die Ländte, an der es liegt, oder die nächste, mit den Zeiten
            laut Fahrplan. Ein Schiff ist gezeichnet, kein bestimmtes Schiff, aus der Ferne grösser, damit man es sieht.</p>
        </Abschnitt>
        <Abschnitt titel="Autos">
          <p>«Autos» zeigt im Feld von 1 km fahrende Autos auf den Autobahnen und Autostrassen und auf den übrigen Strassen. Auf Autobahnen und Autostrassen belegt ist, wo die Fahrbahnen
            liegen (swissTLM3D) und wie viel Verkehr dort fährt: Das Bundesamt für Strassen ASTRA zählt an seinen Zählstellen, wie viele Fahrzeuge
            im Mittel je Stunde am Tag (6 bis 22 Uhr) und in der Nacht fahren. Jede Strecke nimmt die Zählstelle, die über das Netz am nächsten
            liegt; so viele Autos fahren dort zur Uhrzeit der Szene, nachts weniger. Wo im Umkreis von 40 km keine Zählstelle liegt, ist die
            Menge gewählt. Wie viele davon Lastwagen sind, nennt die Zählstelle ebenfalls, je für Tag und Nacht (Anteil Schwerverkehr; ohne Zählstelle gewählt 6 %).
            Die Autos und Lastwagen selbst sind erfunden: Gestalt (etwa jedes fünfte Auto ein SUV, jedes sechste ein Kleinwagen, jedes sechste ein Kombi, jedes fünfzehnte ein Pick-up, jedes zwanzigste ein Sportwagen, jedes fünfundzwanzigste ein Minibus, von Mai bis September jedes sechste der übrigen ein Cabriolet, nach Zufall verteilt), Farbe, Spur und Tempo (rechts 85 km/h, dort fahren alle Lastwagen, links 115 km/h, auf Autostrassen ohne Trennung 80 km/h),
            ebenso, wo genau eines fährt. Die Fahrtrichtung getrennter Fahrbahnen steht in swissTLM3D. Deren Achse liegt dort meist nahe am Mittelstreifen; liegt die Gegenfahrbahn bis 8 m daneben, fahren beide Spuren rechts davon. Wie viele Spuren eine Autobahn hat, steht in keiner unserer Quellen, auf breiten Autobahnen bleibt die rechte Spur darum leer. Von einer Einfahrt fädelt ein Auto von rechts über gut 100 m in die rechte Spur ein und beschleunigt dabei; wie lang die Beschleunigungsspur wirklich ist, steht in keiner unserer Quellen, die Länge ist gewählt. Ein Tipp auf ein Auto oder einen Lastwagen färbt es gelb; «Auto entfernen» oder «Lastwagen entfernen» darüber nimmt es weg, etwa aus einem Stau, «Abbrechen» lässt es fahren; bis das Feld neu geladen wird. Scheinwerfer und Rücklichter leuchten auch am Tag, bei jedem vierten Auto mit runden Scheinwerfern, bei gut einem Drittel der Kleinwagen (etwa jedem 17. Auto) mit je zwei runden auf jeder Seite, Rücklichter eckig, rund, hoch und schmal oder als Band über die ganze Breite, nachts dazu vor jedem Scheinwerfer ein Lichtkegel, je Auto etwas länger oder kürzer, heller oder dunkler, wärmer oder kühler (gewählt). Im Tunnel sind
            sie nicht zu sehen. Solange der Knopf an ist, sind die stehenden Autos auf dem Luftbild weggemalt: Jeder Bildpunkt auf der Fahrbahn
            nimmt die mittlere Farbe der Fahrbahn davor und danach. Unterbrochene Linien werden dabei blasser, im Stau bleiben Autos stehen.</p>
          <p>Auf den übrigen Strassen (Haupt- und Nebenstrassen, Ein- und Ausfahrten) gibt es keine Zählung für jedes Stück. Dort gilt das
            Verkehrsmodell des Bundesamts für Raumentwicklung ARE (Nationales Personenverkehrsmodell 2023 und Güterverkehr des UVEK): Es rechnet für
            jeden Abschnitt, wie viele Fahrzeuge im Mittel am Tag fahren und wie viele davon Lastwagen sind. Das ist ein Modell, keine Messung.
            Auf Tag und Nacht aufgeteilt ist es so wie im Mittel an den Zählstellen des ASTRA, die Lastwagen gleich je Tag und Nacht. An Sonntagen und den Feiertagen des Sonntagsfahrverbots (Neujahr, Karfreitag, Ostermontag, Auffahrt, Pfingstmontag, 1. August, Weihnachten, Stephanstag; nach der Zeit der Szene) fahren keine Lastwagen; Ausnahmebewilligungen sind nicht berücksichtigt. Strassen, auf
            denen laut Modell weniger als 200 Fahrzeuge am Tag fahren, bleiben leer. Erfunden sind hier dazu das Tempo (innerorts 25 bis 35 km/h als Mittel
            samt Halten, ausserorts 50 bis 80 km/h, nach der Breite der Strasse), eine Spur je Richtung. An Kreuzungen und Kreiseln fährt jedes Auto auf eine der Strassen weiter, die dort
            anschliessen, öfter auf eine mit viel Verkehr; welches wohin abbiegt, ist erfunden. Es biegt in einem Bogen ab und passt sein Tempo an. Es gilt der
            Rechtsvortritt: Kommt zugleich ein Auto von rechts, wartet es vor der Kreuzung; wer im Kreisel fährt, hat Vortritt. Wartet es länger als 4 Sekunden, fährt es
            trotzdem, sobald frei ist. Kein Auto fährt in ein anderes: Jedes bremst, wenn vor ihm eines fährt, quert oder einbiegt, und hält etwa 2 m Abstand. Stau kann es geben:
            Wer hinter einem stehenden Auto steht, wartet. Nur wenn Autos im Kreis aufeinander warten und so der Verkehr ganz stillsteht, verschwindet eines nach dem anderen,
            bis es wieder vorwärts geht; es erscheint wieder, sobald es frei ist. Ampeln, Signale, Stoppstrassen und Abbiegespuren stehen in keiner unserer Quellen und fehlen. Kreisel sind laut
            swissTLM3D als Kreisel bezeichnet und werden im Gegenuhrzeigersinn befahren; nur wo eine Strasse endet oder die geladene Gegend aufhört, verschwindet ein Auto
            und beginnt wieder am Anfang seiner Strasse. Weggemalt sind die Autos im
            Luftbild nur auf Strassen ab 6 m Breite. Innerorts hält hie und da ein Auto, weil ein Fussgänger die Strasse quert; die Autos dahinter
            warten, fahren danach an und holen auf, manchmal hupt einer. Auch das ist erfunden: Fussgängerstreifen und Fussgänger stehen in keiner
            unserer Quellen.</p>
          <p>Im Feld von 1 km liegen die Spuren auf Strassen mit Gegenverkehr dort, wo das Luftbild die Fahrbahn zeigt: Quer zur Achse aus
            swissTLM3D wird alle 6 m gemessen, wie weit der Belag reicht, und jede Richtung fährt in der Mitte ihrer Hälfte (Rechtsverkehr). Das ist eine
            Schätzung aus den Farben des Bilds, keine Angabe einer Quelle; wo sie nichts Brauchbares ergibt (Trottoirs im selben Grau, Schatten, Bäume),
            gilt ein Viertel der Breite laut Klasse neben der Achse. Wo die Spuren wirklich liegen, steht in keiner unserer Quellen.</p>
        </Abschnitt>
        <Abschnitt titel="Menschen">
          <p>«Menschen» zeigt in den Feldern von 4 km und 1 km Wartende auf den Perrons, Fussgänger auf den Trottoirs und Wanderer auf den
            Wanderwegen. Belegt ist, wo Perrons, Strassen und Wanderwege liegen, wie viele Menschen an einem Bahnhof am Werktag ein- und aussteigen (SBB)
            und wie viele in einer Hektare wohnen (STATPOP, Bundesamt für Statistik). Wie viele daraus unterwegs sind, zählt keine Quelle, das ist
            gewählt: Auf den Perrons warten so viele, wie wenn die Hälfte der Ein- und Aussteigenden einsteigt, verteilt auf 18 Betriebsstunden, und
            jede Person 5 Minuten wartet; nachts von 1 bis 5 Uhr niemand. Auf den Trottoirs von Strassen in Siedlungen geht je km ein Viertel der
            Einwohner einer Hektare rundum, am Abend und in der Nacht weniger. Auf den Wanderwegen ist es am Tag etwa ein Wanderer alle 1,7 km. Auf den
            Perrons stehen sie in kleinen Gruppen, an den Enden etwas weniger, auf den Trottoirs gehen manche zu zweit oder zu dritt. Die
            Menschen selbst sind erfunden: Gestalt, Kleider, wo genau sie stehen, wohin sie gehen und wie schnell. Sie gehen an Kreuzungen weiter
            und können am Ende eines Wegs verschwinden. Regnet es im Modell (mit «Wetter»), trägt jede dritte Person einen Regenschirm; Form und
            Farben sind erfunden.</p>
          <p>Sind auch «Züge» an, öffnen sich an einem Halt die Schiebetüren auf der Seite des Perrons: einige Sekunden nach der Ankunft laut
            Fahrplan, und sie schliessen einige Sekunden vor der Abfahrt. Zuerst steigen an jeder Tür bis zu drei Personen aus und gehen über den
            Perron davon, dann gehen Wartende aus der Nähe zur Tür und steigen ein; an ihrer Stelle wartet nach einigen Minuten jemand Neues. Wer
            wann und an welcher Tür ein- oder aussteigt, steht in keiner Quelle, das ist erfunden, ebenso die Türen selbst.</p>
        </Abschnitt>
        <Abschnitt titel="Wetter: Wind und Niederschlag">
          <p>«Wetter» zeigt immer vier Windhosen, je eine in der Mitte jedes Viertels des Modells. Die Zahlen über dem Mast sind der Wind in km/h der Station, die dem Platz am nächsten liegt (die Windhose steht
            nicht an der Station): links das Mittel über 10 Minuten, rechts die stärkste Böe; darüber steht die Temperatur in °C. Die
            Windhosen zeigen die Zeit der Szene: in der Vergangenheit die Messung (heute alle 10 Minuten, frühere Tage seit
            dem 1. Januar je Stunde), in der Zukunft die Prognose; wo es für diese Zeit keine Angabe gibt, steht «–» und der Sack hängt grau. Messung und Prognose stammen von den Stationen von
            MeteoSchweiz (SwissMetNet und lokale Prognose für die Station, bis 8 Tage voraus); eine Prognose ist keine Messung. Regen und Wind sind auch zu hören, gerechnete Geräusche,
            lauter mit der Stärke; Schnee bleibt still.</p>
          <p>In jeder Stufe zeigt der Knopf «Wolken» die Wolken laut dem Wettermodell ICON-CH1 von MeteoSchweiz,
            zur Zeit der Szene. Das Modell nennt je Stelle von etwa 1 km, wie viel des Himmels in drei
            Schichten bewölkt ist: tief (vom Boden bis 800 hPa), mittel (800 bis 400 hPa) und hoch (über 400 hPa); hier auf 2 km gemittelt,
            alle 3 Stunden neu, bis gut einen Tag voraus. Gezeichnet sind die Wolken als viele weiche, runde Ballen, die immer zum Betrachter
            schauen, so viele, wie die Prognose Bewölkung nennt; ohne mehr Angaben liegt jede Schicht um eine gewählte Höhe (1'500, 4'200 und
            9'000 m ü. M., etwa die Mitte ihres Druckbereichs) mit gewählter Dicke (800, 1'400 und 900 m). Für die nächsten 24 Stunden des
            neuesten Laufs gibt es mehr: die Bewölkung in jeder der 80 Schichten des Modells mit deren Höhe über Meer. Dann liegen die Ballen in
            der Höhe, die das Modell rechnet, und eine Wolke ist so dick, wie sie dort ist. Form, Grösse, Abstand und Helligkeit der Ballen sind
            gezeichnet, nicht aus der Quelle; je grösser das Modell, desto grösser und weiter auseinander die Ballen, damit Handy und Brille sie
            zeichnen können. Gibt es für die gewählte Zeit keine Prognose (etwa spät am Abend, bevor der nächste Lauf da ist, oder weit in der
            Vergangenheit), fehlen die Wolken; ein Hinweis im Bild steht dann nicht.</p>
          <p>Regen und Schnee kommen aus demselben Wettermodell: je Stelle von 2 km, wie stark es zu dieser Stunde fällt, und die
            Schneefallgrenze. Sie fallen von der untersten gezeichneten Wolke darüber bis auf den Boden, über der Schneefallgrenze als
            Schnee, darunter als Regen; in jeder Stufe dasselbe Wetter. Unter einer dichten Wolke sieht man den Regen von oben nicht. Fehlen die
            Daten des Modells, fällt wie früher der Niederschlag der nächsten Station gleichmässig über das ganze Modell: Regen oder Schnee ab 0,1 mm,
            als Schnee bis 1 °C.</p>
        </Abschnitt>
        <Abschnitt titel="Sonne und Schatten">
          <p>Das Modell zeigt immer den Stand der Sonne über seiner Mitte zu Datum und Uhrzeit, mit Schatten, am Anfang jetzt, ohne Knopf. In der Brille verschieben an der Wand
            −1 h und +1 h die Zeit, −1 Tag und +1 Tag sowie −1 Monat und +1 Monat das Datum, «Jetzt» setzt beides auf jetzt. Am Anfang gilt die
            jetzige Zeit, «Jetzt» leuchtet dann. Oben links im Bild unter dem Suchfeld stehen Datum und Uhrzeit der Szene; ein Tipp darauf öffnet die Zeitreise: Datum, «Jetzt» und die Uhrzeit mit einem Regler auf die Minute. Ein Tipp daneben schliesst sie. Von der gewählten Zeit an läuft die Uhr weiter. Die Zeit
            gilt auch für die Züge und Schiffe laut Fahrplan, so weit der geladene Fahrplan reicht (etwa zwei Wochen ab gestern). Steht die Sonne unter
            dem Horizont, brennt Licht in den Fenstern der Gebäude, abends in vielen, nach Mitternacht in wenigen. Fenster und Stockwerke stehen in
            keiner Quelle: Sie sind gezeichnet, am Tag als dunkle Scheiben, und wie viele nachts brennen, ist eine Annahme. Nachts wird der Himmel dunkel, und es stehen die Sterne bis zur Helligkeit 6 dort, wo sie zu dieser Zeit über
            der Mitte des Modells stehen, dazu der Mond mit der Phase dieses Tages, die helle Seite zur Sonne.</p>
        </Abschnitt>
        <Abschnitt titel="Seen und Seetiefe">
          <p>Bei 22 Seen ist der Grund gemessen: swissBATHY3D von swisstopo, ein Höhenmodell des Seegrunds. Die Oberfläche der Seen bleibt
            das Gelände mit dem Luftbild, wie man sie von oben kennt; den See sieht man in den Wänden im Schnitt, von seiner Oberfläche bis
            zum Grund, nach unten dunkler. Die Tiefen sind gemessen. Der Sockel richtet sich nach der Oberfläche: Reicht ein See tiefer als
            der Sockel, ist sein Grund am Boden des Sockels abgeschnitten. Es sind: Ägerisee, Baldeggersee, Bielersee, Bodensee,
            Brienzersee, Genfersee, Hallwilersee, Lac de Joux, Lago Maggiore, Lungerersee, Murtensee, Neuenburgersee, Rotsee, Sarnersee,
            Sempachersee, Silsersee, Silvaplanersee, Thunersee, Vierwaldstättersee, Walensee, Zürichsee und Zugersee. Alle anderen Seen
            zeigen nur ihre Oberfläche; wie tief sie sind, steht in unseren Quellen nicht. Der Grund ist auf 25 m gemittelt, in der ganzen
            Schweiz auf 500 m, dort nur, wo mindestens die Hälfte eines Felds gemessen ist. Weil er gemittelt ist, steigt er die letzten 40 m
            zum Ufer gleichmässig an, damit es dort nicht senkrecht hinuntergeht; wie das Ufer dazwischen wirklich verläuft, zeigt das Modell
            nicht. Farben des Schnitts sind gewählt.</p>
        </Abschnitt>
        <Abschnitt titel="Untergrund in den Wänden">
          <p>Die Wände des Sockels zeigen, was unter der Oberfläche liegt, so weit es gemessen oder kartiert ist: Das helle, ockerfarbene Band
            ist das Lockergestein über dem Fels, also alles, was nicht fester Fels ist, etwa Kies, Sand, Moräne oder Ablagerungen in Seen.
            Darunter beginnt der Fels, dort bleibt die Wand dunkel. Wie tief der Fels liegt, stammt aus swissBEDROCK von swisstopo, einem
            Modell der Felsoberfläche für die ganze Schweiz; die Quelle gibt dazu an, wie unsicher es ist (hier nicht gezeigt). Hier ist es
            auf 50 m gemittelt. Wo die Wand ganz dunkel ist, liegt der Fels an der Oberfläche oder
            swissBEDROCK gibt dort nichts an. Welches Gestein der Fels ist und wie die Schichten darin liegen, zeigt das Modell nicht. Das
            Band gibt es ab dem Gebiet von 128 km, nicht in der ganzen Schweiz von oben.</p>
        </Abschnitt>
        <Abschnitt titel="Mein Standort">
          <p>Das Fadenkreuz unten rechts im Bild zeigt dich per GPS als roten Punkt im Modell und wählt das Feld um dich. Der Standort bleibt
            auf dem Gerät.</p>
        </Abschnitt>
        <Abschnitt titel="Mit VR-Brille">
          <p>Der Knopf «XR» unten rechts im Bild startet die Brille. Mit einer Brille wie der Meta Quest steht das Modell auf dem Tisch. Ein kurzer Abzug wählt ein Feld, nochmals taucht ein;
            ein gehaltener Abzug trägt das Modell, beide zusammen drehen und skalieren es. Die Greiftaste geht eine Stufe zurück, der
            Thumbstick dreht und hebt, drücken stellt es zurück. Die Knöpfe an den Wänden gehen mit Strahl und Abzug. Auf dem Handy, wo der Browser es kann, beendet der Knopf «Schliessen» oben rechts die Ansicht.</p>
        </Abschnitt>
        <Abschnitt titel="Zu zweit">
          <p>Das Zeichen mit den zwei Handys unten im Bild öffnet unter dem Modell die Wahl: «Raum eröffnen» gibt einen Code aus vier Buchstaben, die andere Person gibt ihn
            auf ihrem Gerät ein, scannt den QR-Code unter dem Modell mit der Kamera oder öffnet den kopierten Link. Wer eröffnet, führt: Die anderen sehen dasselbe Feld in derselben Stufe, dieselben
            Schalter und dieselbe Zeit, auch mit den Stücken, die mit + angesetzt sind (wo das Gerät so viele halten kann, sonst nur das erste Feld); ein neues Feld oder ein Wechsel kommt bei ihnen nach etwa einer Sekunde an. «Führen» übernimmt die Führung. Wer führt, sieht links im Bild vier Werkzeuge: Stecknadel (ein Tipp ins Gelände setzt sie, mit einem Wort oder einer Nummer), Linie
            (Punkt für Punkt tippen, dann «Fertig»), Fläche (Ecke für Ecke, ein Tipp auf den ersten Punkt schliesst sie) und Papierkorb (alles löschen). Die
            anderen sehen die Zeichnungen in Karmin auf dem Gelände, auch durch Berge hindurch, beim Eintauchen am selben Ort.
            Jede Person sieht die anderen als blaue Figur dort, wo sie ins Modell schaut, mit einer Linie zur Stelle, auf die sie zeigt (Maus,
            in der Brille der Strahl). Wer folgt, sieht am Anfang auch mit dem Blick der führenden Person, die Kamera gleitet ihr nach; wer selbst dreht oder zoomt, schaut wieder selbst, «Blick folgen» holt den Blick zurück (nicht in der Brille). Ein Gespräch gibt es nicht, dafür braucht es ein Telefon
            daneben. Ein Raum verfällt nach sechs Stunden.</p>
        </Abschnitt>
        <Abschnitt titel="Ansichten merken und teilen">
          <p>Der Stern unten im Bild merkt sofort, was du gerade siehst, als «Neue Ansicht», der Stift benennt sie um; die Ansicht steht danach unter dem Modell in der Liste. Gemerkt werden die Stufe und das Feld, der Blick der Kamera, die
            Knöpfe, die Zeit (jetzt oder eine Zeitreise) und ob der Ton aus ist. Ein Tipp auf den Namen öffnet die Ansicht wieder. Die Ansichten bleiben nur auf diesem Gerät und gehen verloren, wenn die Daten des Browsers gelöscht werden.
            Das Teilen-Zeichen gibt einen Link, der dieselbe Ansicht auf einem anderen Gerät öffnet; alles steht im Link selbst, nichts geht an einen Server
            von Taktland. Angesetzte Stücke (+) gehören nicht dazu, in der Brille gilt nur das Feld mit den Knöpfen, ohne Blick. Der Stift benennt eine Ansicht um, nach links wischen oder ein Tipp auf den roten Stern löscht sie («Rückgängig» holt sie zurück), «Reihenfolge ändern» verschiebt sie mit ↑ und ↓.</p>
        </Abschnitt>
        <Abschnitt titel="Woher die Daten stammen">
          <ul className="list-disc space-y-1 pl-5">
            <li>Gelände: swissALTIRegio und swissALTI3D, Bundesamt für Landestopografie swisstopo; je tiefer man eintaucht, desto feiner (50 m, 10 m, 5 m, entlang
              der Bahnlinien 2 m).</li>
            <li>Luftbild: SWISSIMAGE (swisstopo), je Kilometer die neueste Aufnahme; was darauf zu sehen ist, zeigt den Stand der Aufnahme, nicht heute.</li>
            <li>Namen der Seen und Flüsse: swissTLMRegio (swisstopo); ein Name erscheint nur, wo er im Bild ganz auf dem See oder entlang dem Fluss Platz hat,
              Flüsse erst in den Feldern von 4 km und 1 km. Die Schrift ist dunkler als das Wasser im Luftbild an dieser Stelle (gewählt).</li>
            <li>Seegrund: swissBATHY3D (swisstopo) für 22 Seen, siehe «Seen und Seetiefe».</li>
            <li>Felsoberfläche unter dem Lockergestein: swissBEDROCK (swisstopo), siehe «Untergrund in den Wänden».</li>
            <li>Ortschaften, Gipfel und Seen der Suche: swissTLMRegio (swisstopo); Orte und Gipfel der Landeskarte 1:1 Million; Kantone: Bundesamt für Statistik BFS.</li>
            <li>Adressen der Suche: Suche von swisstopo (api3.geo.admin.ch), beim Tippen abgefragt.</li>
            <li>Wanderwege: swissTLM3D (swisstopo), alle Wege, die dort als Wanderweg, Bergwanderweg oder Alpinwanderweg eingetragen sind. Gezeigt ist nur ihre
              Lage, ohne Sperrungen, Umleitungen, Zustand und Gefahren; zum Anschauen, nicht für die Planung einer Wanderung. Dafür gelten die Wegweiser vor
              Ort und die offiziellen Wanderkarten.</li>
            <li>Gebäude: swissBUILDINGS3D 3.0 (swisstopo). Bäume und Wald: swissTLM3D (swisstopo). Ob Laub- oder Nadelbaum: Waldmischungsgrad LFI
              (Bundesamt für Umwelt BAFU, Stand 2023), der Anteil Laubbäume an den sichtbaren Kronen, aus Satellitenbildern modelliert, hier auf 50 m gemittelt;
              welcher einzelne Baum Laub- oder Nadelbaum ist, ist danach verteilt, nicht gemessen.</li>
            <li>Züge: Fahrplan als GTFS von opentransportdata.swiss, täglich neu geladen, Verspätungen und Ausfälle als
              GTFS-Realtime von opentransportdata.swiss über spiel.taktland.ch; Weg zwischen den Halten aus dem
              Netz von Taktland (Linien und Kilometrierung der SBB, SBB Open Data, data.sbb.ch; Schienennetz des BAV).</li>
            <li>Masten der Fahrleitung: nur wo das Schienennetz des BAV die Strecke elektrifiziert nennt, auf den Gleisachsen aus swissTLM3D (swisstopo).</li>
            <li>Perrons in den Feldern von 4 km und 1 km: Lage der Kanten und ihre Höhe über dem Gleis (etwa 35 oder 55 cm) laut SBB Open Data
              (BehiG Haltekantesegment, data.sbb.ch), auf der Höhe der Gleisachsen aus swissTLM3D (swisstopo).</li>
            <li>Brücken der Bahn, der Strassen und Wege: Lage und Höhe der Achsen auf Brücken aus swissTLM3D (swisstopo).</li>
            <li>Bauart von Brücken: ob eine Brücke eine Bogen- oder Fachwerkbrücke ist und aus Stein, Beton oder Stahl, laut Wikidata (CC0), wo es
              die Brücke dort mit Lage gibt.</li>
            <li>Verkehr in der Stadt: Aufnahme «Background traffic noise» von Froey_, freesound.org (CC0); Kuhglocken: Aufnahme «cowbells2»
              von deleted_user_229898, freesound.org (CC0); Fluss: Aufnahme «Rapidly Flowing Water (loopable)» von Osiruswaltz, freesound.org (CC0); vorbeifahrendes
              Auto: Aufnahme «car9» von lndip, freesound.org (CC0); Propellerflugzeug: Aufnahme «Propeller plane» von Breviceps, freesound.org (CC0); Helikopter: Aufnahme «Helicopter Swirling» von Tiagorlp, freesound.org (CC0); Pfiff: Aufnahme «Referee whistle blow, gymnasium» von SpliceSound, freesound.org (CC0); Hupen: Aufnahmen «Beeping car horn from inside car, engine off» von misperpodcast, «car horn 1» von 3863 und «Car Horn Honk 01 - Single, Distant» von Brett+Butter, freesound.org (CC0); Möwen: Aufnahme «ES Seagulls from Window 01» von se2001, freesound.org (CC0); Fläche der Seen aus ihrem Umriss laut swissTLMRegio (swisstopo).</li>
            <li>Gebäude ohne Fenster: Gebäudeklasse Industriegebäude oder Behälter, Silos und Lagergebäude laut Gebäude- und Wohnungsregister (GWR),
              Bundesamt für Statistik BFS.</li>
            <li>Schiffe: Fahrplan als GTFS von opentransportdata.swiss, täglich neu geladen; Kurslinien zwischen den
              Ländten: swissTLMRegio (swisstopo).</li>
            <li>Wind, Temperatur, Regen und Schnee: Messungen von MeteoSchweiz (SwissMetNet, alle 10 Minuten, für frühere Tage die Stundenwerte seit dem 1. Januar) und deren lokale Prognose, stündlich bis 8 Tage.</li>
            <li>Gleis der Züge: Gleis laut Fahrplan (opentransportdata.swiss); wo welches Gleis liegt, aus den Sektortafeln der SBB (SBB Open Data, data.sbb.ch) und den Gleisachsen aus swissTLM3D (swisstopo).</li>
            <li>Wolken: Wettermodell ICON-CH1-EPS von MeteoSchweiz (Open Government Data, CC-BY), Kontrolllauf, Bewölkung tief, mittel und hoch, für die nächsten 24 Stunden die Bewölkung in allen 80 Schichten (CLC) mit deren Höhe (HHL), dazu Niederschlagsrate (TOT_PR) und Schneefallgrenze (SNOWLMT), alle 3 Stunden neu.</li>
            <li>Sterne: Hipparcos-Katalog der ESA, aufbereitet von d3-celestial (Olaf Frohn, BSD-Lizenz).</li>
            <li>Sonnenstand und Sternenhimmel: gerechnet nach den Näherungen des Astronomical Almanac; der Mond nach einer kurzen Näherung seiner Bahn.</li>
            <li>Kirchen für die Glocken: swissTLMRegio (swisstopo).</li>
            <li>Menschen: Perrons (SBB Open Data), Ein- und Aussteigende am Werktag je Bahnhof (SBB Open Data), Einwohner je Hektare (STATPOP 2025,
              Bundesamt für Statistik BFS, data.geo.admin.ch), Strassen und Wanderwege (swissTLM3D), Siedlungen (swissTLMRegio).</li>
            <li>Autos: Fahrbahnen der Autobahnen und Autostrassen aus swissTLM3D (swisstopo); Verkehr je Stunde am Tag und in der Nacht an den Zählstellen
              der Strassenverkehrszählung, übergeordnetes Netz, Bundesamt für Strassen ASTRA (data.geo.admin.ch); auf den übrigen Strassen die
              Fahrbahnen aus swissTLM3D und der Tagesverkehr laut Modell «Belastung Personen- und Güterverkehr Strasse», Bundesamt für
              Raumentwicklung ARE (NPVM 2023 und AMG des UVEK, data.geo.admin.ch).</li>
          </ul>
        </Abschnitt>
        {/* Michael, 2026-11-08: «Nicht Was gezeichnet oder angenommen ist sondern Was erfunden ist» */}
        <Abschnitt titel="Was erfunden ist">
          <p>Das Modell ist ein Modell, kein Abbild der Wirklichkeit. Was nicht aus einer Quelle stammt, sondern erfunden ist (gezeichnet, gewählt oder angenommen):</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>Sockel, Knöpfe, Masten, Schilder, Windhosen und ihre Grössen; die Windhosen stehen nicht an den Stationen.</li>
            <li>Wolken: ihre Form als Ballen, deren Grösse, Abstand, Lage im Feld (zufällig verschoben, teils mit kleineren Ballen daneben) und Helligkeit (unten grauer); ausserhalb der nächsten 24 Stunden auch ihre Dicke
              und die Höhe jeder Schicht (gewählt nach der Mitte ihres Druckbereichs).</li>
            <li>Züge und Schiffe: Länge, Gestalt und Farbe, das Anfahren und Bremsen der Züge (0,5 m/s², gewählt) und das gleichmässige Tempo der Schiffe zwischen zwei Halten, der Weg dazwischen, 5 Minuten Stehen am Start- und Endbahnhof, an Halten, für die der Fahrplan Ankunft und Abfahrt in derselben Minute nennt, Ankunft 10 Sekunden davor und Abfahrt 20 Sekunden danach, und dass jeder Zug links neben dem Weg fährt,
              damit Züge in Gegenrichtung aneinander vorbeifahren. Im Bahnhof gilt das Gleis laut Fahrplan; welche Gleisachse zu welcher Gleisnummer gehört,
              ist aus der Lage der Sektortafeln geschlossen, nicht angegeben, und unterirdische Gleise fehlen. Wie die Züge davor und danach einspuren, ist gewählt.</li>
            <li>Ein Feld ist ein Quadrat, keine Region und kein Tal: Deren Grenzen stehen in keiner Quelle.</li>
            <li>Wände der Gebäude: je Gebäude einer von acht hellen Putztönen, etwas heller oder dunkler, immer derselbe am selben Ort (gewählt, die
              Fassadenfarbe steht in keiner Quelle); Fenster, Stockwerke und wie viele Fenster nachts brennen; ein flaches Dach, wo die Quelle
              Wände und Grundfläche, aber kein Dach nennt. Auf den Dächern liegt das Luftbild
              (SWISSIMAGE): Es ist von oben aufgenommen, bei hohen Gebäuden liegt das Dach im Bild etwas daneben.</li>
            <li>Perrons: Die SBB nennt die Lage am Gleis; die Kante ist 1,65 m neben der Gleisachse gezeichnet und folgt zwischen den Punkten der SBB
              dem Gleis laut swissTLM3D. Wo die SBB nur eine Kante nennt (Aussen- und Hausperrons), ist der Perron 4 m breit, auf der Seite seiner
              Sektortafeln; ist die Seite nicht bekannt, fehlt er. Die Perrons stehen 50 cm höher als laut Daten, sonst deckt sie das gemittelte
              Gelände teils zu. Farbe gewählt. Dächer, Treppen und Unterführungen fehlen, sie stehen in keiner
              unserer Quellen mit ihrer Form, unterirdische Perrons ebenso.</li>
            <li>Decken über Gleisen (etwa das Parking über dem Bahnhof Bern), wo es Gebäude gibt: Das Luftbild zeigt dort das Dach; es liegt auf der
              Decke, darunter ist der Boden anthrazit und gekörnt gezeichnet (gewählt). Als Decke gilt ein Dach aus swissBUILDINGS3D mindestens 4 m über
              einem Gleis laut swissTLM3D; bisher nur entlang der Strecken von Müntschemier über Bern und Biel/Bienne nach Neuchâtel.</li>
            <li>Masten der Fahrleitung in den Feldern von 4 km und 1 km: Lage, Abstand (alle 50 m, 3 m neben dem Gleis), Höhe und Gestalt sind erfunden,
              belegt ist nur, dass die Strecke elektrifiziert ist. Ebenso Fahrdraht und Tragseil darüber: Höhe, Durchhang und Hänger sind gewählt, und
              ob ein einzelnes Gleis elektrifiziert ist, steht in keiner unserer Quellen. Die Züge rücken dort auf die nächste Gleisachse, das ist nicht immer das Gleis, auf dem sie wirklich fahren. Sie bleiben auf einem Gleis, bis ihre Spur mehr als 3 m davon abweicht, und wechseln dann in einer S-Kurve über gut 120 m; Weichen stehen in keiner unserer Quellen, wo und wie ein Zug das Gleis wechselt, ist gewählt.</li>
            <li>Brücken in den Feldern von 4 km und 1 km: belegt sind Lage und Höhe und bei Bahnbrücken, wie viele Gleise nebeneinander liegen. Breite (bei
              Strassen ohne Angabe in der Klasse), Querschnitt mit Schotter, Belag und Brüstungen und das gemalte Aussehen sind gewählt, gleich wie im
              Führerstand von Taktland; Pfeiler fehlen, Stücke unter 12 m fehlen. Der Belag der Strassenbrücken hat die Farbe der Strasse an ihren
              Enden im Luftbild, und an ihren Enden liegt die Brücke auf dem gezeichneten Gelände, dazwischen ist ihre Höhe laut swissTLM3D um diesen
              Unterschied gleichmässig verschoben, damit sie ohne Stufe an die Strasse anschliesst. Wo Wikidata eine Bogen- oder Fachwerkbrücke nennt, steht darunter
              ein Bogen mit Stützen und Pfeilern oder darüber ein Fachwerk in der Farbe des Materials: belegt ist nur die Bauart, Form, Spannweite,
              Zahl der Stützen und Masse sind erfunden. Unter jeder gezeichneten Brücke ist das Luftbild übermalt: Die Brücke
              auf dem Luftbild läge sonst als zweite Brücke unten im Tal. Was dort zu sehen ist, Wasser, Hang oder Boden, ist aus dem Bild daneben
              aufgefüllt und erfunden, keine Aufnahme.</li>
            <li>Strassen- und Bahnhofslicht mit den Gebäuden: die Lampen und ihre Masten sind erfunden, keine Quelle kennt sie. Belegt ist nur, wo Strassen, Gleise,
              Siedlungen und Bahnhöfe liegen (swissTLM3D, swissTLMRegio); Abstand, Farbe, Helligkeit, Höhe und Stellung der Masten sind gewählt. Ebenso die
              Innenbeleuchtung der Züge, ihre drei weissen Stirnlampen, die zwei roten Schlusslampen und die Lichtkegel.</li>
            <li>Menschen: alle, ihre Gestalt, Kleider, Lage, Richtung und Tempo, und die Anteile, mit denen aus den Ein- und Aussteigenden und den
              Einwohnern eine Menge wird; wer an einem Halt aus- und einsteigt, die Schiebetüren der Züge und wann sie sich öffnen und schliessen.</li>
            <li>Autos und Lastwagen: ihre Gestalt (auch welche SUV, Pick-up, Kleinwagen, Kombi, Minibus, Sportwagen oder Cabriolet sind), Farbe, Lichter und Lichtkegel, Spur, ihr Tempo und wo genau eines fährt; zwei Spuren je Fahrbahn, alle Lastwagen rechts;
              auf den übrigen Strassen eine Spur je Richtung, das Tempo nach der Breite, Kreuzungen ohne Ampeln und Vortritt.
              Belegt sind die Fahrbahnen mit ihrer Fahrtrichtung (swissTLM3D) und die Menge je Stunde an den Zählstellen des ASTRA; auf den übrigen
              Strassen ist die Menge aus dem Verkehrsmodell des ARE gerechnet, nicht gezählt. Unter den fahrenden Autos ist das Luftbild übermalt. Die Halte für
              Fussgänger, die Fussgänger selbst, das Bremsen, Anfahren und Hupen dabei.</li>
            <li>Geräusche der Umgebung: Bus, Kühe, Traktor und das Flugzeug hoch oben sind im Programm erzeugt, Verkehr, Kuhglocken, Fluss, Möwen, das
              vorbeifahrende Auto und das Propellerflugzeug sind Aufnahmen von einem anderen Ort; die Fussgänger, für die Autos halten, und wann dabei gehupt wird, sind erfunden; das Flugzeug und der Helikopter, die man dazu fliegen sieht, sind erfunden: Gestalt, Farben, Höhe (150 und 120 m über dem Gelände), Richtung und Tempo; wann gehupt wird, ist gewählt; dass Möwen nur an Seen ab 15 km² und am Tag rufen, ist gewählt; dass Kühe bis 2'000 m weiden, ist gewählt; wie oft sie kommen und wie laut, ist gewählt; belegt ist nur, wo Siedlungen und Flüsse liegen.</li>
            <li>Höhe und Form der Bäume und ihr Abstand im Wald, nicht gemessen. Sie wiegen im Wind
              nach dem gemessenen Mittel der vier Windhosen (MeteoSchweiz); wie stark und wie schnell, ist gezeichnet.</li>
            <li>Laub- oder Nadelbaum: welcher einzelne Baum es ist, nach dem Anteil laut BAFU verteilt; nur wo dieser fehlt, nach der Höhe über Meer: bis 800 m im Wald
              40 % Nadelbäume, bei einzelnen Bäumen 10 %, darüber mehr, ab 1'500 m nur Nadelbäume (gewählt).</li>
            <li>Regen und Schnee fallen schräg, je stärker der Wind der Windhosen, desto schräger; gezählt wird das Mittel aus mittlerem Wind und Böe (die beiden
              Zahlen über der Windhose), ganz schräg ab 45 km/h; Schnee schräger als Regen (gewählt).</li>
            <li>Laubbäume durchs Jahr, nach dem Datum der Szene: Austrieb etwa Mitte April bis Anfang Mai, zuerst heller, Herbstfarben ab
              Mitte Oktober, die Krone voll und braun bis orange, bis der Baum zwischen Anfang November und gegen Weihnachten kahl ist, dann nur Stamm und
              gezeichnete Äste; jeder Baum ein paar Tage früher oder später, weiter oben
              im Frühling später und im Herbst früher. Tage und Farben sind gewählt, nicht gemessen; die Farbe im Sommer ist die des Luftbilds.</li>
            <li>Kirchenglocken und Schiffshorn: im Programm erzeugt; belegt sind nur die Lage der Kirchen und die Abfahrten laut Fahrplan.</li>
            <li>Der Mond: grösser als am Himmel, seine Flecken gezeichnet; Ort und Phase gerechnet.</li>
            <li>Bewölkung, Regen und Schnee aus Sonnenschein, Niederschlag und Temperatur der Station, wo das Wettermodell fehlt; Dichte, Tempo und Grösse
              der Tropfen und Flocken; dass sie an der untersten gezeichneten Wolke beginnen; Regen- und Windgeräusch gerechnet.</li>
            <li>Farben der Höhenlinien, der Wanderwege, des Wassers im Schnitt, des Lockergesteins in den Wänden und des Himmels in Dämmerung und Nacht.</li>
            <li>Die Tiefe des Sockels: Er reicht bis etwas unter den tiefsten Punkt der Oberfläche, bei Seen unter ihren Spiegel; in der Brille sitzen die Knöpfe in diesem Band, auch dort, wo ein See im Schnitt liegt; was unter dem Fels liegt, steht in keiner unserer Quellen.</li>
            <li>Schatten wirft nur, was im Modell liegt; Berge ausserhalb, Wolken und Dunst fehlen.</li>
          </ul>
        </Abschnitt>
        {/* wie 3D-Land entstanden ist, für Leute ohne Erfahrung mit Programmieren per Gespräch (Michael, 2026-10-25: «damit sich
            jemand, der nichts mit Vibe-Coding macht, vorstellen kann, wie 3D-Land sich Schritt für Schritt aufgebaut und entwickelt hat») */}
        <Abschnitt titel={eigeneSeite ? 'Über 3D-Land' : 'Über die Virtuelle Schweiz'}>
          {/* in der Ich-Form, unterschrieben (Michael, 2026-10-29: «wie die Produktion und Entwicklung und die Idee gewesen ist», «Erwähne aber
              auch, dass Diverses eben doch erfunden ist»), derselbe Text für LinkedIn; 2026-11-05 nach Michaels Wortlaut überarbeitet (nur
              «Oktober» statt der Tage, Wanderer zuerst, «im Dialog mit der KI», seine Fehlerbeispiele, Unschönheiten, Schlusssatz) */}
          <p>Eigentlich wollte ich nur die Schweiz in 3D sehen. Daraus ist 3D-Land geworden. Angefangen hat es im Oktober 2026 als Spiel
            «3D Schweiz» in Taktland, seither heisst es 3D-Land.</p>
          {/* das Zielpublikum (Michael, 2026-11-02: «Personen, die ein Bahnerlebnis wollen», «für Wanderer, die die Wanderwege auch mal
              dreidimensional auf einer Schweizer Karte sehen möchten. Auch zur Nachverfolgung») */}
          <p className="mt-2">Für wen ist 3D-Land? Für Wanderinnen und Wanderer, die ihre Wege einmal dreidimensional sehen möchten: Alle
            Wanderwege der Schweiz liegen auf dem Gelände, gelb, rot und blau wie auf den Wegweisern. Für alle, die die Bahn erleben wollen: Die
            Züge fahren nach Fahrplan durch das Modell, man tippt einen an und fährt in Taktland im Führerstand mit, bis an sein Ziel. Mit
            «Mein Standort» wandert ein roter Punkt mit, auf der Wanderung wie im Zug, und man sieht im Modell, wo man gerade unterwegs ist. Und
            für alle, die die Schweiz einfach gern von oben anschauen, mit dem Wetter von heute und der Sonne zu jeder Stunde.</p>
          <p className="mt-2">Selber kann ich keine einzige Zeile programmieren. 3D-Land ist im Dialog mit der KI entstanden. Ich habe beschrieben, was ich
            sehen möchte, und Claude, eine künstliche Intelligenz von Anthropic, hat den Code geschrieben. Claude hat auch die offenen Daten von
            swisstopo, MeteoSchweiz und dem öffentlichen Verkehr gesucht und aufbereitet. Schritt für Schritt kam dazu: Stufe um Stufe bis
            hinunter auf einen Kilometer, Sonne und Schatten, Gebäude und Bäume, Wanderwege, Wetter mit Windhosen, Regen und Wolken aus dem
            Wettermodell, der Sternenhimmel, die Tiefe der Seen, Züge und Schiffe nach Fahrplan und die VR-Brille.</p>
          <p className="mt-2">Meine Rolle: Ideen haben, ausprobieren, Fehler machen und Fehler finden. Entscheiden. Fehler gab es viele. Der
            Seegrund fiel zum Beispiel am Ufer senkrecht bis auf den Sockelgrund ab, in Bern ragten die Züge über die Dächer, und in diversen
            Bergstrecken fuhren die Züge Achterbahn. So ist 3D-Land in vielen kleinen Runden gewachsen: ein Wunsch, ein Versuch, ein Blick darauf,
            eine Korrektur. Noch immer hat es diverse Unschönheiten, die ich Schritt für Schritt korrigieren will.</p>
          <p className="mt-2">Wichtig war mir, dass so viele Daten wie möglich echt sind. Gelände, Luftbild, Gebäude, Seetiefen, Wetter und Fahrplan stammen aus
            genannten Quellen. Erfunden ist dagegen vieles am Aussehen: die Farben des Himmels, die Form der Züge und Schiffe, wie viele Fenster
            abends brennen und wie hell, die Lichtkegel der Züge, Form und Dicke der Wolken, ob ein Baum ein Laub- oder ein Nadelbaum ist.</p>
          <p className="mt-2">Ohne künstliche Intelligenz gäbe es 3D-Land nicht, jedenfalls nicht von mir. Die Bildmarke und das Auftaktbild habe
            ich mit ChatGPT gestaltet.</p>
          {/* nur auf 3dland.ch (Michael, 2026-11-20: «Auch auf 3dland.ch unter Über 3D-Land einfügen», wie in «Über Taktland») */}
          {eigeneSeite && <p className="mt-2">3D-Land ist meine kleine Hommage an den öffentlichen Verkehr der Schweiz.</p>}
          <p className="mt-2">Und nun viel Spass beim Entdecken der Schweiz. In einer etwas anderen Perspektive.</p>
          {/* in Taktland ohne Namen darunter (Michael, 2026-11-08: «Hier braucht es meinen Namen nicht»), auf 3dland.ch weiter mit */}
          {eigeneSeite && <p className="mt-3 font-medium">Michael Veikko Seiler</p>}
        </Abschnitt>
      </div>
      </>)}
    </div>
  )
}

/* ---------- die Zeichnung ---------- */

/** Der Sockel unter dem Gelände (Michael, 2026-10-19: «auf einem Holzsockel … wie ein Deko-Element»; vorher liefen die Ränder ins
 *  Leere; danach: «kein Holz mehr sondern eine schwarze Wand, die sich aber dennoch schattieren lässt», «etwas höher»): rundum
 *  eine Wand von der Kante des Geländes bis unter seinen tiefsten Punkt, darunter eine breitere Platte, beide fast schwarz und im
 *  Licht schattiert. Masse als Anteil der Breite des Modells, nicht aus einer Quelle. */
const SOCKEL_WAND = 0.06, SOCKEL_PLATTE = 0.025, SOCKEL_UEBERSTAND = 0.012
/** je Seite ein eigener Grauton (Norden, Osten, Süden, Westen), damit man die Seiten gut unterscheidet; das Licht kommt dazu */
const SOCKEL_WAND_FARBEN = ['#363636', '#404040', '#4c4c4c', '#3a3a3a'], SOCKEL_PLATTE_FARBE = '#2c2c2c'

/** in der Brille: das Modell so breit auf Tischhöhe, so weit vor dir (wie die Modellbahn) */
const BRILLE_BREITE_M = 1.2, BRILLE_TISCH_M = 0.8, BRILLE_ABSTAND_M = 0.9
/** Knöpfe an den Wänden: wie weit sie vorstehen, als Anteil der Breite des Modells (aus, an, die flache Anzeige der Zeit), und
 *  in welcher Farbe sie leuchten (Gelände gelb, Gebäude und Bäume grün, Sonne rot); gewählt, nicht aus einer Quelle */
/** so lange blenden sich Höhenlinien und Orte von vorne nach hinten ein und rückwärts aus (Michael, 2026-10-22: «innerhalb von 2
 *  oder 3 Sekunden») */
const VERLAUF_S = 2.5
/** so stark leuchtet die Schrift eines ausgeschalteten Knopfs von selbst (gewählt) */
const SCHRIFT_LEUCHTET = 0.85
/** der Himmel ganz in der Nacht und die Grösse der hellsten Sterne in Bildpunkten (gewählt) */
const HIMMEL_NACHT = new THREE.Color('#070d1a'), HIMMEL_NACHT_OBEN = new THREE.Color('#02050b')
/** der Himmel am Tag unten und oben, hell und im Dunkelmodus des Geräts; mit «Sonne» an gilt am Tag immer der helle, wie draussen
 *  (Michael, 2026-10-29: «Warum so dunkler Himmel?» um 10:15 Uhr im Dunkelmodus) */
const HIMMEL_HELL = ['#f2f8fd', '#74a9dd'], HIMMEL_DUNKEL = ['#0d1b2a', '#050c16']
/** ob das Gerät gerade im Dunkelmodus ist; folgt dem Wechsel (er geschah vorher nur beim Öffnen, danach blieb der Himmel wie er war) */
function useGeraetDunkel() {
  // seit 2026-12-05 nach der Einstellung der App (wie Gerät, hell oder dunkel)
  return useDunkel()
}
const KNOPF_DRAUSSEN = 0.011, KNOPF_DRIN = 0.003, KNOPF_FLACH = 0.0015
// Sonne orange (Michael, 2026-10-25: «Der Knopf Sonne soll orangefarben sein»; vorher rot)
// Gebäude gräulich statt grün wie die Bäume (Michael, 2026-10-28: «Den Knopf Gebäude gräulich machen»), Farbe gewählt
/** Breite der Knöpfe rechts an der Wand, je Anteil der Breite des Modells (gewählt) */
const KNOPF_B = 0.075
/** so viel der Länge einer Wand füllen die Knöpfe, so viel des Bands ihre Höhe an der längsten Wand (gewählt) */
const KNOPF_WAND_ANTEIL = 0.94, KNOPF_HOCH = 0.62
// mit «Sonne» an wird der Sockel um so viel der Wand höher, darin eine zweite Reihe mit Datum, Uhrzeit und den Knöpfen für die Zeit;
// zwischen den Gruppen der ersten Reihe ein Abstand so breit (Teil der Breite des Modells; Michael, 2026-10-30, gewählt)
const SOCKEL_ZEIT = 0.75, KNOPF_ABSTAND = 0.03
// Stufe Schweiz nur das Land (Michael, 2026-11-10: «A) Nur die Schweiz zeigen», nach «dieses Bild mit dem Kasten und den verpixelten Rändern …
// könnten ästhetisch schöner sein»): das Gelände ausserhalb der Landesgrenze (BFS g1, data/kartengrund.json) ausgeblendet, eine Wand entlang
// der Grenze bis zum tiefsten Punkt, darunter der Sockel mit den Knöpfen wie bisher, oben mit einem dunklen Deckel; Farben und Masse gewählt
/** Stufe Schweiz (Michael, 2026-11-14): das Ausland dunkelgrau bis so viele Weiten um die Mitte, dahinter die Kuppel im selben Dunkelgrau, ohne Verlauf (Michael: «Kein Verlauf. Nur dunkel bleiben»; kurz vorher gegen oben hellblau);
 *  das Grau so, wie der beleuchtete Deckel im Bild erscheint, gewählt */
const AUSLAND_BIS = 2.4, AUSLAND_HORIZONT = '#2a2a2a', AUSLAND_OBEN = '#2a2a2a', AUSLAND_VERLAUF: [number, number] = [0, 0.6]
const LAND_MASKE_PX = 4096, LAND_SCHRITT_M = 250, LAND_WAND_FARBE = '#3c3c3c', LAND_DECKEL_TIEFER = 0.0005
/** die Schalter auf dem Bildschirm (Michael, 2026-11-14), Reihenfolge und Farben wie an den Wänden; Symbole gezeichnet, gewählt */
const SCHALTER_SYMBOLE: Array<{ art: Schalter; name: string; farbe: string; nurFeld?: boolean; nurNah?: boolean; nichtGrob?: boolean; abstand?: boolean; symbol: ReactNode }> = [
  { art: 'orte', name: 'Orte', farbe: '#ffd23c', symbol: <><path d="M12 21.5s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" /><circle cx="12" cy="10.3" r="2.3" /></> },
  { art: 'zuege', name: 'Züge', farbe: '#ff4d6d', nichtGrob: true, abstand: true, symbol: <><rect x="6" y="3" width="12" height="14" rx="3" /><path d="M6 10.5h12M9.5 14h.01M14.5 14h.01M8.5 21l2-4M15.5 21l-2-4" /></> },
  { art: 'schiffe', name: 'Schiffe', farbe: '#2ee6d6', nichtGrob: true, symbol: <><path d="M3.5 14.5h17l-2.2 4.5H5.7z" /><path d="M7 14.5V10h10v4.5M10 10V7h4v3M3 21.5c1.5 0 1.5-.8 3-.8s1.5.8 3 .8 1.5-.8 3-.8 1.5.8 3 .8 1.5-.8 3-.8 1.5.8 3 .8" /></> },
  { art: 'autos', name: 'Autos', farbe: '#ff9de2', nurFeld: true, nurNah: true, symbol: <><path d="M4 16.5v-3.2l2-4.8h12l2 4.8v3.2z" /><path d="M4 13.3h16" /><circle cx="7.5" cy="17.5" r="1.6" /><circle cx="16.5" cy="17.5" r="1.6" /></> },
  { art: 'menschen', name: 'Menschen', farbe: '#e8b48f', nurFeld: true, symbol: <><circle cx="9" cy="6.5" r="2.3" /><path d="M5 20.5v-5.5a4 4 0 0 1 8 0v5.5" /><circle cx="16.5" cy="8.5" r="1.9" /><path d="M15.5 13a3.3 3.3 0 0 1 4.5 3v4.5" /></> },
  { art: 'wandern', name: 'Wandern', farbe: '#ffd23c', nichtGrob: true, abstand: true, symbol: <><path d="M12 21.5V3" /><path d="M12 5h6.5l1.8 2-1.8 2H12M12 11.5H5.5l-1.8 2 1.8 2H12" /></> },
  { art: 'hoehen', name: 'Höhen 1\'000 m', farbe: '#ffd23c', symbol: <><path d="M3 18h18" /><path d="M6 13h12" /><path d="M9 8h6" /></> },
  { art: 'gipfel', name: 'Gipfel', farbe: '#ffd23c', symbol: <><path d="M2.5 20l7-12.5 3.5 6 2.5-3.5 6 10z" /><path d="M7.4 11.3l2.1 1.3 1.6-1.4" /></> },
  { art: 'wolken', name: 'Wolken', farbe: '#ffffff', symbol: <path d="M7 18.5h10.5a4 4 0 0 0 .3-8A6 6 0 0 0 6.3 9.3 4.6 4.6 0 0 0 7 18.5z" /> },
  { art: 'wind', name: 'Wetter: Wind und Niederschlag', farbe: '#5ab4ff', symbol: <><path d="M4.5 21.5V3" /><path d="M4.5 4.5l15 2.2v5.6l-15 2.2z" /><path d="M9.5 5.2v8.6M14.5 6v7" /></> },
]
const LICHT = { gelaende: '#ffd23c', umwelt: '#4cd964', gebaeude: '#c4c8cc', sonne: '#ff9a1f', wind: '#5ab4ff', zuege: '#ff4d6d', schiffe: '#2ee6d6', autos: '#ff9de2', menschen: '#e8b48f', wolken: '#ffffff' }
/** Schattenkarte in der Brille: 2048 statt 4096 Bildpunkte, ein Viertel des Speichers (eine Annahme zur Grafik der Brille, nicht gemessen) */
const BRILLE_SCHATTEN_PX = 2048
/** ein Zug so lang, eine Annahme fürs Bild (die Länge eines Zugs steht nicht im Fahrplan); höchstens so viele zugleich */
// die Wagen seit 2026-11-20 20 % länger (ZugForm.ts): der Zug wird um so viel länger, damit Breite und Höhe bleiben (vorher 880 Einheiten der Form)
const ZUG_LAENGER = (ZUG_LOK_M + ZUG_WAGEN * (ZUG_WAGEN_M + ZUG_LUECKE_M)) / 880
const ZUG_LAENGE_KM = 0.2 * ZUG_LAENGER, ZUEGE_HOECHSTENS = 600
/** so viele Schiffe höchstens im Modell, und aus der Ferne mindestens so lang wie dieser Anteil des Abstands der Kamera (gewählt) */
const SCHIFFE_HOECHSTENS = 200, SCHIFF_FERN = 0.02
/** aus der Ferne ist ein Zug mindestens so lang wie dieser Anteil des Abstands der Kamera (vorher 1,2 %, Michael, 2026-10-26: «Züge aus der Ferne etwas grösser»), gewählt */
const ZUG_FERN = 0.018
/** fürs Zuggeräusch: ein Zug dort, wo die Kamera hinschaut, klingt wie aus so vielen Metern, nähere und fernere im selben Verhältnis (gewählt) */
const ZUG_HOEREN_BLICK_M = 150
/** Züge zu hören nur in diesen Stufen (Michael, 2026-11-16) */
const ZUG_HOEREN_STUFEN: Stufe[] = ['ort', 'nah']
/** Pfiff zur Abfahrt (Michael, 2026-11-10: «5 (Pfiff)»): nur bei einem Zug bis so viele Meter (wie fürs Zuggeräusch gerechnet), nach aussen leiser (gewählt) */
const PFIFF_BIS_M = 600, PFIFF_VOR_S = 5
/** Horn eines Schiffs beim Ablegen (Michael, 2026-11-10, gewählt): bis so viele Meter wie fürs Zuggeräusch gerechnet, ein Horn trägt weiter (gewählt) */
const HORN_BIS_M = 2500
/** in der Brille: so viele Meter fürs Ohr je Meter zwischen Kopf und Zug im Raum (gewählt): 3 cm klingen wie 30 m, laut; 15 cm wie 150 m,
 *  halb so laut; ab 2,5 m still */
const ZUG_HOEREN_BRILLE = 1000
/** Autos: Vorbeifahrt voll bis 20 m, im Quadrat leiser, still ab 300 m (Abstand fürs Ohr wie bei den Zügen, gewählt) */
const AUTO_HOEREN_VOLL_M = 20, AUTO_HOEREN_BIS_M = 300
/** Geräusche der Umgebung (Michael, 2026-11-09): voll bis so viel Abstand der Kamera zur Mitte des Blicks, still ab BIS; in der Brille der Abstand
 *  des Kopfs zum Gelände unter ihm in Metern des Raums; ein Fluss voll bis 60 m, still ab 400 m; Siedlung in 3 × 3 Punkten im Abstand von 150 m;
 *  Siedlung und Flüsse auch so weit ausserhalb des Modells (alles gewählt) */
const UMGEBUNG_BLICK_VOLL_M = 1500, UMGEBUNG_BLICK_BIS_M = 6000, UMGEBUNG_BRILLE_VOLL_M = 0.25, UMGEBUNG_BRILLE_BIS_M = 0.9
/** der Verkehr der Stadt weiter (Michael, 2026-11-09: «Stadtrauschen hört man teilweise kilometerweit»): auch im Feld von 16 km, voll bis 5 km Abstand der
 *  Kamera, still ab 25 km, in der Brille still ab 1,5 m; die Siedlung dafür in 5 × 5 Punkten im Abstand von 600 m (bis 1,2 km weit; gewählt) */
const UMGEBUNG_STADT_BLICK_VOLL_M = 5000, UMGEBUNG_STADT_BLICK_BIS_M = 25000, UMGEBUNG_STADT_BRILLE_BIS_M = 1.5, UMGEBUNG_STADT_FERN_SCHRITT_M = 600
/** Kirchenglocken (Michael, 2026-11-10, gewählt): voll bis 150 m neben einer Kirche, still ab 1,5 km, mit der Nähe wie der Stadtverkehr (gewählt) */
const KIRCHE_VOLL_M = 150, KIRCHE_BIS_M = 1500
/** Möwen: Seen ab 15 km² (Michael), am Ufer voll bis 150 m, still ab 600 m (gewählt) */
const UMGEBUNG_SEE_KM2 = 15, UMGEBUNG_SEE_VOLL_M = 150, UMGEBUNG_SEE_BIS_M = 600
const UMGEBUNG_FLUSS_VOLL_M = 60, UMGEBUNG_FLUSS_BIS_M = 400, UMGEBUNG_STADT_SCHRITT_M = 150, UMGEBUNG_RAND_M = 500
/** so viel der Grösse haben die Züge in den Feldern von 4 km und 1 km (Michael, 2026-10-28: «ungefähr 60%»), gewählt */
const ZUG_NAH_MASS = 0.6
/** so hoch bleibt die Kamera mindestens über dem Gelände, in km (Michael, 2026-11-06: «bis circa 3 Meter über den Boden die Perspektive richten
 *  können»; vorher 0,4 % der Breite des Modells, im Feld von 1 km 4 m, in dem von 4 km 16 m); gewählt */
const KAMERA_UEBER_GELAENDE_KM = 0.003
/** Doppelklick am Desktop im Feld von 1 km: zwei Klicks bis so viele ms und km auseinander, Flug in so vielen s auf diesen Anteil des Abstands, gewählt */
const NAEHER_DOPPEL_MS = 450, NAEHER_DOPPEL_KM = 0.04, NAEHER_S = 0.7, NAEHER_FAKTOR = 0.4
/** zurück aus dem Führerstand (Michael, 2026-11-11: «muss oberhalb des Zuges aus dem selben Winkel und Entfernung Sicht auf den Zug geschaltet werden.
 *  Die Kamera muss vom gleichbleibenden Kamerastandort den Zug verfolgen bis er aus dem Ausschnitt fährt oder man die Perspektive selber wechselt»):
 *  so lange wird der Zug gesucht, und so viele Bilder ohne ihn gilt er als hinausgefahren; gewählt */
const RUECKKEHR_SUCHEN_MS = 60_000, RUECKKEHR_WEG_BILDER = 30
/** auf Augenhöhe (Michael, 2026-11-10): das Auge so hoch über dem Gelände, die Kamera so weit hinter dem Drehpunkt, die vordere Schnittebene,
 *  Tempo beim Gehen (Pfeiltasten, Thumbstick; mit Umschalt zehnmal so schnell) und Drehen in der Brille (alles gewählt) */
/** Ich-Blick in der Brille: Tempo des Bogens in m/s (so weit springt man, etwa 15 m), ab so viel Grad nach oben gilt der Himmel, Höhe des Männchens
 *  auf dem Tisch, Punkte des Bogens (gewählt) */
/** zu zweit: Farbe der anderen und ihr Kopf auf dem Bildschirm so gross wie dieser Teil des Abstands (gewählt) */
const ANDERE_FARBE = '#1f6fd1', ANDERE_BILD = 0.012
/** wie schnell die Kamera dem Blick des Führenden nachgleitet (je Sekunde, gewählt) */
const FOLGEN_JE_S = 2.5, FOLGEN_LOS_PX = 6
const ICH_FLUSS_M = 15, ICH_TASTEN_KM = 0.002
const ICH_BOGEN_MS = 12, ICH_HIMMEL_GRAD = 45, ICH_MANN_TISCH_M = 0.06, ICH_BOGEN_PUNKTE = 40
const STEHEN_AUGE_M = 1.7, STEHEN_DREH_KM = 0.00001, STEHEN_NAH_KM = 0.0001, STEHEN_GEHEN_MS = 4, STEHEN_DREHEN_RS = 1.6
/** die vordere Schnittebene der Kamera: höchstens 10 m, nah am Boden die Hälfte der Höhe darüber, mindestens 0,5 m (sonst fehlt der Boden vor
 *  dem Auge); gewählt */
const KAMERA_NAH_KM = 0.01, KAMERA_NAH_MIN_KM = 0.0005
/** Fahrbahnen im Luftbild messen nur, wo es mindestens so viele Bildpunkte je m hat (im Feld von 1 km; im Feld von 4 km mit 2,5 m je Punkt ergab die Probe bei Naters fast nichts), gewählt */
const MESS_PX_JE_M = 1
/** Schiebetüren: Farbe der Öffnung und des Türblatts, höchstens so viele offene Türen zugleich (gewählt) */
const TUER_LOCH_FARBE = '#1b1b1b', TUER_BLATT_FARBE = '#c4c4c4', TUEREN_HOECHSTENS = 1500
/** im Feld von 1 km noch kleiner, etwa 3 m breit und 4 m hoch, damit Züge im Bahnhof nebeneinander und unter den Perrondächern Platz haben
 *  (Michael, 2026-10-30, Bern: «Bei dieser Ansicht sind die Züge etwas zu gross … unter der Decke sind und nicht an der Decke ankommen»; vorher
 *  wie im Feld von 4 km gut 5 m breit und fast 7 m hoch), gewählt */
const ZUG_NAH_1KM_MASS = 0.35
/** über so viele Meter des Zugs (in seiner Grösse im Modell) wird die Höhe unter ihm gemittelt, gewählt */
const ZUG_GLATT_M = 300
/** so viele Zugbreiten liegt die Mitte eines Zugs links neben dem Weg: zwei Züge in Gegenrichtung fahren nebeneinander, wie bei Linksverkehr
 *  auf zwei Gleisen (Michael, 2026-10-26: «aneinander vorbeifahren und nicht … durcheinander»); welches Gleis, steht in keiner unserer Quellen, gewählt */
const ZUG_LINKS = 0.7
/** im Bahnhof liegt jeder Zug auf einer eigenen Spur nach seinem Gleis laut Fahrplan (Michael, 2026-10-29, Biel: «fahren Züge in stehende Züge.
 *  Könnten die einfahrenden … frühzeitig einen Gleiswechsel machen?»): die Gleise des Bahnhofs, die in den geladenen Fahrten vorkommen, nach
 *  ihrer Nummer nebeneinander, je ZUG_SPUR Zugbreiten, um die Mitte des Wegs; in den letzten und ersten ZUG_SPUR_ANLAUF_M vor und nach dem Halt
 *  gleitet der Zug auf seine Spur (Abstand, Anlauf und dass die Nummern der Reihe nach liegen, gewählt: wo die Gleise wirklich liegen, steht in
 *  keiner unserer Quellen) */
const ZUG_SPUR = 1.1, ZUG_SPUR_ANLAUF_M = 600, ZUG_SPUR_GERADE_M = 200
/** Bahnbrücken: Dicke der Platte und wie tief der Schotter unter der Gleisachse liegt; gewählt, in keiner Quelle (die übrigen Masse und das
 *  Aussehen in komponenten/Bruecken.ts) */
const BRUECKE_DICKE_M = 1.6, BRUECKE_GLEIS_UNTER_M = 0.5
/** so weit neben einer Gleisachse darf ein Zug mit seinem Versatz zur Spur liegen, sonst rückt er zum Weg zurück (m, gewählt; Gleise liegen etwa
 *  4,5 m auseinander) */
const ZUG_IM_FELD_M = 8
/** Lage der Züge quer zum Weg (zugQuer): Raster, Median, Breite des Gleiswechsels und der Höhe je Seite, in m Weg (Michael, 2026-11-17: «frühzeitig,
 *  vielleicht 100 oder 200 Meter früher»), gewählt */
const ZUG_GLEIS_BLEIBT_M = 3, ZUG_GLEIS_SPUR_M = 2.5, ZUG_QUER_ALT_MS = 3000, ZUG_ANSCHLUSS_M = 300, ZUG_QUER_RASTER_M = 10, ZUG_QUER_MEDIAN_M = 40, ZUG_QUER_WECHSEL_M = 60, ZUG_QUER_HOEHE_M = 30
/** ein Mast der Fahrleitung so nah an einer Gleisachse auf einer Brücke steht auf ihr (m, gewählt) */
const MAST_AUF_BRUECKE_M = 6
/** freie Spuren zum Ausweichen der Reihe nach (in ZUG_SPUR) und wie schnell ein Zug hingleitet, gewählt */
const ZUG_AUSWEICHEN = [0, 1, -1, 2, -2, 3, -3], ZUG_AUSWEICHEN_JE_S = 0.5
/** so weit sucht ein Zug in den Feldern von 4 km und 1 km die nächste Gleisachse, gewählt */
const ZUG_GLEIS_SUCHE_M = 30, ZUG_GLEIS_EIN_M = 2.5, ZUG_TUNNEL_NAH_M = 10, ZUG_GLEIS_WINKEL = Math.cos((25 * Math.PI) / 180)
/** höchstens so viele Zugbreiten liegt die äusserste Spur neben dem Weg; in grossen Bahnhöfen rücken die Spuren dafür enger (Michael, 2026-10-30,
 *  Zürich HB: «Die Züge … verkehren ziemlich weit nördlich des Hauptbahnhofes. Sie fahren auf den Autostrassen»: bis 2026-10-30 je 1,6 Zugbreiten
 *  der alten Form ohne Grenze, bei gut 25 Gleisnummern bis 125 m neben dem Weg), gewählt */
const ZUG_SPUR_HOECHSTENS = 12
/** die Nummer eines Gleises laut Fahrplan, die Zahl am Anfang; ohne Zahl null */
function gleisNummer(g: string | null) {
  const m = g ? /^\s*(\d+)/.exec(g) : null
  return m ? Number(m[1]) : null
}
/** das Gleisfeld eines Bahnhofs quer zum Weg (Michael, 2026-10-30, Zürich HB: die Züge fuhren auf den Strassen nördlich des Bahnhofs, der Weg
 *  liegt dort am Nordrand des Felds): wo die Gleisachsen aus swissTLM3D ohne Tunnel, höchstens GLEISFELD_WINKEL schräg zum Weg, drei Linien
 *  quer zum Weg (am Halt und GLEISFELD_VERSATZ_M davor und danach) schneiden; das Feld reicht von der Achse nächst dem Weg (höchstens
 *  GLEISFELD_NAH_M daneben) so weit, wie die Achsen höchstens GLEISFELD_LUECKE_M auseinander liegen (alles gewählt). t in Metern links der
 *  Richtung (le, ln); welche Nummer auf welchem Gleis liegt, steht in keiner unserer Quellen */
const GLEISFELD_WINKEL = Math.cos((30 * Math.PI) / 180), GLEISFELD_VERSATZ_M = 80, GLEISFELD_NAH_M = 25, GLEISFELD_LUECKE_M = 15, GLEISFELD_WEIT_M = 250
function gleisFeld(stuecke: GleisStueck[], pe: number, pn: number, le: number, ln: number): { t0: number; t1: number } | null {
  const de = ln, dn = -le, ts: number[] = []
  for (const st of stuecke) {
    if (st.tunnel) continue
    for (let i = 1; i < st.e.length; i++) {
      const ae = st.e[i - 1], an = st.n[i - 1], be = st.e[i], bn = st.n[i]
      const se = be - ae, sn = bn - an, sl = Math.hypot(se, sn)
      if (sl === 0 || Math.abs((se * de + sn * dn) / sl) < GLEISFELD_WINKEL) continue
      for (const v of [-GLEISFELD_VERSATZ_M, 0, GLEISFELD_VERSATZ_M]) {
        // Schnitt der Linie q + t·(le, ln) mit dem Stück a + u·s
        const qe = pe + de * v, qn = pn + dn * v, nenner = se * ln - sn * le
        if (Math.abs(nenner) < 1e-9) continue
        const u = ((qe - ae) * ln - (qn - an) * le) / nenner
        if (u < 0 || u > 1) continue
        const t = ((ae + u * se - qe) * le + (an + u * sn - qn) * ln)
        if (Math.abs(t) <= GLEISFELD_WEIT_M) ts.push(t)
      }
    }
  }
  if (!ts.length) return null
  ts.sort((a, z) => a - z)
  let k = 0
  for (let i = 1; i < ts.length; i++) if (Math.abs(ts[i]) < Math.abs(ts[k])) k = i
  if (Math.abs(ts[k]) > GLEISFELD_NAH_M) return null
  let a = k, z = k
  while (a > 0 && ts[a] - ts[a - 1] <= GLEISFELD_LUECKE_M) a--
  while (z < ts.length - 1 && ts[z + 1] - ts[z] <= GLEISFELD_LUECKE_M) z++
  return ts[z] - ts[a] > 1 ? { t0: ts[a], t1: ts[z] } : null
}
/** die App von Taktland, auf deren Bahnhofseiten das Zugschild verweist */
const TAKTLAND_APP = 'https://taktland.ch/app/'
/** auf 3dland.ch (auch in dessen Testfassung) führt der Link des Zugs zu taktland.ch, in Taktland selbst auf die Seite des Bahnhofs */
const AUF_3DLAND = /3dland/.test(window.location.hostname) || /3dland\.html$/.test(window.location.pathname)
/** so weit neben einem Wagen (Winkel vom Auge) trifft ein Tipp den Zug noch, 1,25°, gewählt */
// halb so weit wie vorher (2,5°; Michael, 2026-11-06: «wenn man einen Ausschnitt wählen will man einen Zugdetail angezeigt bekommt wenn man auf einen
// Bahnhof klickt. Bitte … die Toleranz etwas enger machen»)
/** der rote Knopf «In den Führerstand» im Schild eines Zugs, Bildpunkte auf dem Schild (gewählt) */
const SCHILD_KNOPF_PX = 46
// Schild eines Zugs oder Schiffs höchstens so breit wie dieser Anteil des Bilds, auf schmalen Handys sonst über den Rand (Michael, 2026-11-20:
// «Das feld ist auf dem Mobile zu gross»; gewählt)
const SCHILD_HOECHSTENS_BREIT = 0.92
const schildGroesse = new THREE.Vector2()
function schildEinpassen(sp: THREE.Sprite, renderer: THREE.WebGLRenderer, kamera: THREE.PerspectiveCamera) {
  if (renderer.xr.isPresenting || !sp.userData.b) return
  renderer.getSize(schildGroesse)
  const f = schildGroesse.y / (2 * Math.tan((kamera.fov * Math.PI) / 360))
  const m = Math.min(1, (SCHILD_HOECHSTENS_BREIT * schildGroesse.x) / Math.max(1e-9, sp.userData.b * f))
  sp.scale.set(sp.userData.b * m, sp.userData.h * m, 1)
  // immer ganz im Bild (Michael, 2026-12-01: «Schild immer ganz im Bild»): steht der Zug nah am Rand, rückt das Schild seitlich ins Bild,
  // sein Fuss bleibt über dem Zug; nach oben und unten wie bisher
  const w = (2 * sp.scale.x * f) / schildGroesse.x
  const x = sp.getWorldPosition(schildOrt).project(kamera).x
  const rand = (2 * SCHILD_RAND_PX) / schildGroesse.x
  const lo = 1 - (1 - rand - x) / w, hi = (x + 1 - rand) / w
  sp.center.x = lo > hi ? 0.5 : Math.min(hi, Math.max(lo, 0.5))
}
/** so viele Bildpunkte Abstand hält das Schild zum Rand des Bilds (gewählt) */
const SCHILD_RAND_PX = 6
const schildOrt = new THREE.Vector3()
/** so weit stehen die Knöpfe «Auto entfernen» über der Mitte des gewählten Fahrzeugs im Bild (Bildpunkte); gewählt */
const AUTO_KNOPF_UEBER_PX = 22
const ZUG_TIPP_WINKEL = (1.25 * Math.PI) / 180
/** ein Auto antippen: getroffen bis so viele halbe Längen neben seiner Mitte oder bis ZUG_TIPP_WINKEL vom Auge; gewählt gelb (gewählt) */
const AUTO_TIPP_LAENGE = 1.3, WAHL_FARBE = new THREE.Color('#ffd23f')
/** in der Brille, wo der Strahl mit der Hand zittert, 4°, gewählt */
const ZUG_TIPP_WINKEL_BRILLE = (4 * Math.PI) / 180
/** so leuchtet ein Zug unter dem Strahl, gelblich wie die eingeschalteten Knöpfe (Faktor je Farbe, über 1 hellt auf), gewählt */
const ZUG_ZIEL_HELL: [number, number, number] = [1.5, 1.25, 0.45]
/** so stark neigt sich ein Wagen höchstens, 6° (wie in der Modellbahn ZUG_NEIGUNG_MAX, dort 4°), gewählt */
const ZUG_NEIGUNG = (6 * Math.PI) / 180
/** nachts, wenn in den Gebäuden Licht brennt (fensterNacht), leuchten die Züge (Michael, 2026-10-29: «sollen auch die fahrenden Züge eine
 *  Innenbeleuchtung aufweisen, sowie die Stirnlichter sollen auf die Strecke leuchten. Nur dezent, aber sichtbar»): das Fensterband warm von
 *  innen und vor der Lok ein Lichtkegel auf dem Boden, dreimal so lang wie die Lok und vorne viermal so breit wie der Zug; Farben und Stärke
 *  gewählt, in keiner Quelle */
const ZUG_INNEN_FARBE = '#ffd49a', ZUG_INNEN_HELL = 0.75
/** (Michael, 2026-10-29: «Die Stirnlichter der Züge 20% weniger hell», vorher 0,6) */
const ZUG_STIRN_FARBE = '#fff1d6', ZUG_STIRN_HELL = 0.48, ZUG_STIRN_LAENGE = 3, ZUG_STIRN_BREITE = 4
/** am Halt leuchten die Stirnlampen weiter (Michael, 2026-10-29: «Stehende Züge sollen das Frontlicht aktiv haben … So würde man sehen in
 *  welche Richtung er abfährt»), der Kegel dort kürzer und schwächer, damit sich die vielen Züge in grossen Bahnhöfen nicht zu einem weissen
 *  Fleck addieren (Länge in Loks und Anteil der Stärke gewählt) */
const ZUG_STIRN_HALT_LAENGE = 1.5, ZUG_STIRN_HALT_HELL = 0.5
/** die ganze Länge des Zugs in den Einheiten der Form (Lok, Wagen und Lücken) */
const ZUG_GANZ_M = ZUG_LOK_M + ZUG_WAGEN * (ZUG_WAGEN_M + ZUG_LUECKE_M)
/** eine Hälfte eines geteilten Zugs: Lok, ein Wagen, Steuerwagen (der Steuerwagen ist Wagen 2; gewählt) */
const ZUG_HALB_LETZT = 2
/** zwei Stirnlampen vorne unten an der Lok, links und rechts, immer an wie bei echten Zügen und dem Vorbild (Michael, 2026-10-29:
 *  «Bitte zwei Lichter machen ähnlich wie bei diesem Modell», sein Bild eines Zugs mit zwei Lampen unten an der Front): je Lampe ein
 *  heller Punkt und nachts ein eigener Lichtkegel; Lage und Grösse als Anteil von Breite und Höhe des Zugs, gewählt */
/** so weit liegt der Zug mindestens über dem gezeichneten Gelände (gewählt) */
const ZUG_UEBER_BODEN_M = 0.2
/** nur so weit unter dem Gelände gilt die Achse als gemittelter Einschnitt; tiefer liegt sie unter einer Decke (gewählt) */
const ZUG_UEBER_BODEN_BIS_M = 4
const ZUG_LAMPE_SEITE = 0.28, ZUG_LAMPE_HOEHE = -0.21, ZUG_LAMPE_R = 0.07, ZUG_LAMPE_FARBE = '#fffaf0'
/** dazu wie bei Schweizer Zügen (Michael, 2026-10-29: «inkl dem Vorschlag mit den drei Lampen und roten Lampen»): vorne eine dritte
 *  weisse Lampe oben in der Mitte, das Dreieck des Zugspitzensignals, und am Steuerwagen hinten zwei rote Schlusslampen an der Stelle
 *  der unteren; die Lage oben (Höhe und Abstand von der Spitze als Anteil der Höhe des Zugs) und das Rot gewählt */
// die dritte Lampe über der Frontscheibe (Michael, 2026-11-10: «das mittlere Licht muss allerdings weiter oben, überhalb der Windschutzscheibe sein»; vorher -0,02 und 0,012)
// seit 2026-11-10 vorne im Kasten auf dem Dach (LICHTKASTEN_* in ZugForm.ts)
const ZUG_LAMPE_OBEN_HOEHE = 0.49, ZUG_LAMPE_OBEN_ZURUECK = 0.415, ZUG_SCHLUSS_FARBE = '#ff2a1a', ZUG_LAMPEN = 6
/** der Lichtkegel als Bild: hell an der Lok, nach vorne breiter und schwächer */
function stirnBild() {
  const c = document.createElement('canvas'), x = c.getContext('2d')!
  c.width = 64; c.height = 128
  const d = x.createImageData(c.width, c.height)
  for (let j = 0; j < c.height; j++) {
    const t = j / (c.height - 1), breit = 0.18 + 0.82 * t
    for (let i = 0; i < c.width; i++) {
      const u = (i / (c.width - 1)) * 2 - 1, a = Math.pow(1 - t, 1.4) * Math.exp(-((u / breit) ** 2) * 3)
      const o = (j * c.width + i) * 4
      d.data[o] = d.data[o + 1] = d.data[o + 2] = 255; d.data[o + 3] = Math.round(255 * Math.min(1, a * 1.3))
    }
  }
  x.putImageData(d, 0, 0)
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
/** Schrift in der Brille, Höhe eines Schilds in Metern */
const BRILLE_SCHRIFT_M = 0.022

/** Höhen auf ganzen Tausend Metern (Michael, 2026-10-20: «alle 1000m … 1000m Rot, 2000m Gelb, 3000m Grün, 4000m Blau»), als Linie
 *  auf dem Gelände und in den Wänden, ohne Scheiben (Michael, 2026-10-24); die Farben sind gewählt, nicht aus einer Quelle */
const HOEHEN_STUFEN: Array<[number, string, string]> = [[1000, '#e0242b', 'rot'], [2000, '#f2c200', 'gelb'], [3000, '#2b9e4a', 'grün'], [4000, '#2a6fdb', 'blau']]
/** die Linien der Höhen in Bildpunkten, beim Zoomen gleich breit (Michael, 2026-10-21: «wenn ich hereinzoome werden die Linien
 *  nicht dicker») */
const HOEHEN_LINIE_PX = 1.6
/** die Zahl an der Linie: Grösse auf dem Bildschirm je Bildpunkt ihres Bilds, in der Brille ihre Höhe in Metern (gewählt) */
const HOEHEN_ZAHL_GROESSE = 0.0007, HOEHEN_ZAHL_BRILLE_M = 0.012
/** Wanderwege (Michael, 2026-10-21: «alle Wanderwege der Schweiz»): Farben nach den Wegweisern, gelb, weiss-rot und weiss-blau,
 *  hier als Linie in der Farbe, ohne weissen Rand (Michael, 2026-10-24: «Wanderwege brauchen keine weisse Umrahmungen mehr»);
 *  Breite in Bildpunkten */
const WANDER_FARBEN: Record<number, string> = { 1: '#e6a800', 2: '#d0102b', 3: '#1f5fd6' }
const WANDER_NAMEN: Array<[number, string]> = [[1, 'Wanderweg'], [2, 'Bergwanderweg'], [3, 'Alpinwanderweg']]
const WANDER_PX = 1.4
/** Ortschaften: Mast als Anteil der Breite des Modells, ab welchem Rang und wie viele je Stück, Farbe wie die Bahnhöfe der
 *  Modellbahn (BAHNHOF_GRAU in Relief.tsx); Auswahl und Masse gewählt, nicht aus einer Quelle */
const ORT_MAST = 0.035, ORT_GRAU = '#2a2a2a'
/** alle Schilder mit leicht abgerundeten Ecken, in Bildpunkten des Schildbilds (Michael, 2026-10-25: «Alle Schilder leicht abgerundete Ecken») */
const SCHILD_RUND_PX = 6
/** Breite des Masts in Bildpunkten (Michael, 2026-10-21: «leicht dicker»; vorher 1) */
const ORT_MAST_PX = 2
/** der Mast so dunkelgrau wie das Schild, ohne Rand (Michael, 2026-10-29: «Die Masten sind zu dick und sollen gleichfarbig wie die Tafel
 *  sein»; vorher kurz mit einem hellen Rand von 4 Bildpunkten, damit man sie vor dunklem Hintergrund sieht) */
function mastMitRand(geo: LineSegmentsGeometry, kern: LineMaterial) {
  const mast = new LineSegments2(geo, kern)
  mast.renderOrder = 2
  return mast
}
/** welche Orte bereitstehen (ab Rang, höchstens so viele, Abstand als Anteil der Breite); gezeigt werden davon nur die im Bild,
 *  mindestens ORT_MIN und höchstens ORT_MAX (Michael, 2026-10-25: «Immer mindestens 3, wenn vorhanden, und maximal 5. Wenn man
 *  einzoomt und wegzoomt, muss diese Zahl 3 bis 5 … berücksichtigt werden») */
const ORT_AB_RANG: Record<Stufe, number> = { schweiz: 4, gross: 2, mittel: 2, region: 1, ort: 0, nah: 0 }
const ORT_ANZAHL: Record<Stufe, number> = { schweiz: 200, gross: 250, mittel: 250, region: 300, ort: 200, nah: 60 }, ORT_ABSTAND = 0.012
const ORT_MIN = 3, ORT_MAX = 5
// das Wasser im Schnitt der Wände: immer etwas dunkler als die Fläche, damit man die Kante klar sieht, nach unten zum Grund hin dunkler,
// am dunkelsten ab WASSER_DUNKEL_M Tiefe (Michael, 2026-10-25: «Die Wasseroberfläche muss immer mindestens so hell sein wie die
// Schnittkante … gegen unten zum Grund her leicht dunkler»); im selben Licht wie die Fläche (Normale nach oben), Farben gewählt, nicht gemessen
const WASSER_SCHNITT_OBEN = '#3478a6', WASSER_SCHNITT_MITTE = '#285f86', WASSER_SCHNITT_UNTEN = '#1a4464', WASSER_DUNKEL_M = 120
// Anteile der Tiefe für die Punkte einer Säule im Schnitt, oben dichter
const WASSER_SCHNITT_STUFEN = [0, 0.04, 0.1, 0.2, 0.35, 0.55, 0.8, 1]
/** das Lockergestein über dem Fels im Schnitt der Wände (swissBEDROCK): Farbe gewählt, der Fels bleibt die dunkle Wand */
const LOCKER_FARBE = '#8a6e48'
/** Knöpfe an den Wänden: auf dem Bildschirm als Anteil der Bildhöhe, in der Brille in Metern */
const KNOPF_BILD = 0.06, KNOPF_BRILLE_M = 0.045
/** Höhe und Kronenradius je Art (Einzelbaum, Wald, Wald offen, Gebüschwald, Gehölzfläche), wie im Führerstand (BAUM_FORM in
 *  Relief.tsx): in keiner Quelle */
const BAUM_FORM: Array<[number, number]> = [[12, 3.5], [20, 3.2], [15, 4], [4, 2.2], [9, 3]]

interface Welt {
  setzeWahl: (f: Feld | null) => void
}

/** sRGB → linear, für die Farben der Ecken */
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })

/** ein runder Knopf mit + oder − als Bild */
function knopfBild(plus: boolean, an: boolean) {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const x = c.getContext('2d')!
  x.fillStyle = an ? 'rgba(255,255,255,0.95)' : 'rgba(200,200,200,0.85)'
  x.strokeStyle = an ? KARMIN : '#8a8a8a'
  x.lineWidth = 7
  x.beginPath(); x.arc(48, 48, 42, 0, Math.PI * 2); x.fill(); x.stroke()
  x.fillStyle = an ? KARMIN : '#8a8a8a'
  x.fillRect(26, 44, 44, 9)
  if (plus) x.fillRect(43.5, 26, 9, 44)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/**
 * Eine Szene für alle Stufen: Renderer, Kamera und eine laufende Sitzung in der Brille bleiben, nur das Gelände wird neu
 * gebaut. In der Brille (Michael, 2026-10-18: «muss auch immersiv auf der Brille gespielt werden können») steht das Modell
 * auf dem Tisch; ein kurzer Abzug wählt mit dem Strahl ein Feld oder drückt einen Knopf an der Wand, ein zweiter auf das Feld
 * taucht ein; ein gehaltener Abzug trägt das Modell, beide ziehen es grösser oder kleiner und drehen es (wie die Modellbahn);
 * die Greiftaste geht eine Stufe zurück, der Thumbstick dreht und hebt.
 */
/** Anfangsblick in einem Ausschnitt (nicht in der ganzen Schweiz): so viel der Breite des Ausschnitts an der Mitte im Bild, so hoch über dem
 *  Horizont (Grad), so weit westlich von Süden (Grad); gewählt nach Michaels Bildschirmfoto vom 2026-11-02 */
const BLICK_AUSSCHNITT_BREITE = 1.0, BLICK_AUSSCHNITT_HOEHE = 26, BLICK_AUSSCHNITT_WEST = 20
/** Anfangsblick in der ganzen Schweiz (Michael, 2026-11-15): Ziel in LV95, so viele km an ihm im Bild, Grad über dem Horizont und westlich von Süden */
const BLICK_SCHWEIZ_ZIEL: [number, number] = [2618000, 1155000], BLICK_SCHWEIZ_BREITE_KM = 125, BLICK_SCHWEIZ_HOEHE = 40, BLICK_SCHWEIZ_WEST = 15

function Ansicht({ b, stufe, wahl, waehlen, abwaehlen, eintauchen, zurueck, info, brilleRef, zusatz, knoepfe, erweitern, scheiben, orte, gipfel, gebaeude, baeume, umweltHier, meldung, wandern, zuege, zuegeDa, schiffe, autos, menschen, wolken, sonnenAn, schalten, sonne: stand, sonnenZeilen, jetztAn, zeitSchieben, standort, windAn, windWerte, windOrte, nieder, niederModell, vollbild: _vollbild = false, strich = null, stehen = false, andere = [], lageRef, zeichnungen = [], zeichnenKlick = null, folgeId = null, blickLos, vorFuehrerstand, ansichtTick = 0 }: {
  /** zählt hoch, wenn eine gemerkte Ansicht geöffnet wird (ihre Kamera wartet in ansichtKamera) */
  ansichtTick?: number
  /** beim Wechsel in den Führerstand: welcher Zug und wo die Kamera zu ihm steht, damit «Zurück» dorthin führt */
  vorFuehrerstand?: (z: Pick<Rueckkehr, 'fahrt' | 'versatz'>) => void
  /** zu zweit: die anderen im Raum und wohin die eigene Lage geht */
  andere?: Andere[]
  /** zu zweit: wessen Blick die Kamera folgt (auf dem Bildschirm), und was eigenes Drehen meldet */
  folgeId?: string | null
  blickLos?: () => void
  lageRef?: { current: (() => Lage | null) | null }
  /** auf Augenhöhe: die Kamera auf dem Gelände, in der Brille das Modell in Originalgrösse */
  stehen?: boolean
  /** im Vollbild steht oben rechts das Kreuz, die Zeilen dort rücken darunter */
  vollbild?: boolean
  /** Verlauf eines Tunnels in LV95, gestrichelt auf dem Gelände */
  strich?: Array<[number, number]> | null
  /** zu zweit eingezeichnet (die eigenen oder die der führenden Person) und, wenn man zeichnet, wohin ein Tipp ins Gelände geht (LV95, Weite in m) */
  zeichnungen?: Zeichnung[]; zeichnenKlick?: ((e: number, n: number, weiteM: number) => void) | null
  b: Bestand; stufe: Stufe; wahl: Feld | null; waehlen?: (e: number, n: number) => void
  /** ein Tipp neben das Modell nimmt die Wahl zurück (Michael, 2026-10-24: «neben das Modell tippen … die Auswahl verschwindet») */
  abwaehlen: () => void
  eintauchen: () => void; zurueck: () => void
  /** was in der Brille über dem gewählten Feld steht */
  info: string[] | null
  brilleRef: React.MutableRefObject<(() => Promise<void>) | null>
  zusatz: Zusatz | null
  knoepfe: Knoepfe | null; erweitern: (s: Seite, plus: boolean) => void
  scheiben: boolean; orte: boolean; gipfel: boolean; gebaeude: boolean; baeume: boolean; meldung: string | null
  /** Sonnenstand zur gewählten Zeit über dem Ort (für die Sterne), null: die feste Sonne wie bisher, ohne Schatten */
  sonne: (Sonnenstand & { zeit: Date; la: number; lo: number }) | null
  /** was der Schalter der Sonne in der Brille zur Zeit sagt, und wie die Brille die Zeit verschiebt */
  sonnenZeilen: string[] | null
  /** «Jetzt» gedrückt: die Zeit ist die jetzige */
  jetztAn: boolean
  zeitSchieben: (art: 'stunde' | 'tag' | 'monat' | 'jetzt', um: number) => void
  /** Wanderwege zeigen (in den Stufen 16 km, 4 km und 1 km) */
  wandern: boolean
  /** Züge laut Fahrplan zeigen (ab der Stufe 16 km), zuegeDa: der Knopf dazu */
  zuege: boolean; zuegeDa: boolean
  /** Schiffe laut Fahrplan zeigen (ab der Stufe 16 km) */
  schiffe: boolean
  /** Autos auf den Strassen (nur im Feld von 1 km) */
  autos: boolean
  menschen: boolean
  /** die Wolken laut Wettermodell, ein eigener Knopf */
  wolken: boolean
  /** Gebäude und Bäume gibt es hier */
  umweltHier: boolean
  /** die Sonne mit Zeit ist an; ein Schalter um, in der Brille an den Wänden */
  sonnenAn: boolean; schalten: (art: Schalter) => void
  /** die Windhose: an, was sie zeigt, wo die Station steht */
  windAn: boolean; windWerte: Array<{ wind: Wind | null; name: string | null }>; windOrte: (punkte: Array<{ e: number; n: number }>) => void
  /** Regen oder Schnee zur gewählten Stunde, null: nichts fällt */
  nieder: { art: 'regen' | 'schnee'; staerke: number } | null
  /** was laut Wettermodell über dem Modell fällt (fürs Geräusch), undefined ohne dessen Daten */
  niederModell: (x: { art: 'regen' | 'schnee'; staerke: number } | null | undefined) => void
  /** der eigene Standort per GPS in LV95, null: aus */
  standort: { e: number; n: number } | null
}) {
  // für den Bau des Sockels, ohne dass er bei jedem Schalten neu gebaut wird
  // die Schalter an den Wänden nur in der Brille und in XR (Michael, 2026-11-14), auf dem Bildschirm als Symbole über dem Bild
  const [brilleAn, setBrilleAn] = useState(false)
  const sonneFuerSockel = useRef(false)
  sonneFuerSockel.current = sonnenAn && brilleAn
  const huelle = useRef<HTMLDivElement>(null)
  const [grafikWeg, setGrafikWeg] = useState(false)
  // zählt die Retuschen unter Brücken: die Gebäude werden danach neu gesetzt, damit Dächer über Brücken ihr eigenes Bild bekommen
  const [retuschen, setRetuschen] = useState(0)
  // Höhe der gezeichneten Strassenbrücken für die Autos (deckSuche in Bruecken.ts)
  const deckRef = useRef<((e: number, n: number, h: number) => number | null) | null>(null)
  /** die offenen Türen haltender Züge am Perron, je Bild von den Zügen gesetzt, für das Ein- und Aussteigen der Menschen */
  const offeneTueren = useRef<OffeneTuer[]>([])
  // ob im Modell gerade Regen gezeichnet wird (Wettermodell oder Station, nur mit «Wetter»): dann trägt ein Teil der Menschen einen Schirm
  const regnet = useRef(false)
  if (import.meta.env.VITE_S3D_TEST) (window as unknown as { s3dRegen: (x: boolean) => void }).s3dRegen = (x) => { regnet.current = x }
  const welt = useRef<Welt | null>(null)
  const kern = useRef<{
    renderer: THREE.WebGLRenderer; szene: THREE.Scene; kamera: THREE.PerspectiveCamera; steuerung: OrbitControls
    wurzel: THREE.Group; inBrille: () => boolean; setzeHimmel: () => void; himmel: THREE.Color; himmelTag: THREE.Color; himmelOben: THREE.Color; himmelObenTag: THREE.Color
    himmelMalen: () => void
    sterne: Sternenhimmel
    jeBild: Array<() => void>; wenn: { tipp: ((p: THREE.Vector3) => void) | null; zurueck: () => void; stehen: ((p: THREE.Vector3) => void) | null; stehenAus: () => void; stehenStart: THREE.Vector3 | null; daneben: (() => void) | null; zeichnen: ((p: THREE.Vector3) => void) | null; auto: ((r: THREE.Ray) => boolean) | null }
    stehenSetzen: (p: THREE.Vector3 | null) => void
    /** zu zweit: wo man ist (Kopf oder Kamera), wohin man schaut und zeigt, als Punkte im Modell */
    lageJetzt: () => { kopf: THREE.Vector3; blick: THREE.Vector3; zeigt: THREE.Vector3 | null; brille: boolean }
    tafel: THREE.Sprite; tafelSetzen: (zeilen: string[] | null, ueber?: THREE.Vector3) => void
    sonne: THREE.DirectionalLight; himmelLicht: THREE.HemisphereLight
    anfangSetzen: () => void
    verlauf: Record<'hoehen' | 'orte' | 'gipfel', { p: number; ziel: number; ebene: THREE.Plane }>
  } | null>(null)
  const cb = useRef({ waehlen, abwaehlen, eintauchen, zurueck, erweitern, zeitSchieben, schalten })
  cb.current = { waehlen, abwaehlen, eintauchen, zurueck, erweitern, zeitSchieben, schalten }

  // einmal: Renderer, Kamera, Steuerung, Brille
  useEffect(() => {
    const el = huelle.current!
    const dunkel = istDunkel()
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(2, devicePixelRatio))
    renderer.setSize(el.clientWidth, el.clientHeight)
    renderer.xr.enabled = true
    el.appendChild(renderer.domElement)
    const szene = new THREE.Scene()
    // der Himmel; mit der Sonne unter dem Horizont dunkler, dazu die Sterne (Effekt zum Sonnenstand)
    const himmelTag = new THREE.Color(dunkel ? '#0d1b2a' : '#f2f8fd'), himmel = himmelTag.clone()
    // gegen oben dunkler (Michael, 2026-10-25: «Himmel gegen oben dunkler», dann «unten noch heller und oben kräftigeres Blau», dann «heller oben und unten»): ein Verlauf über das Bild vom Ton unten bis zu diesem
    // oben, als Bild hinter dem Modell, nicht nach der Blickrichtung; Farben gewählt
    const himmelObenTag = new THREE.Color(dunkel ? '#050c16' : '#74a9dd'), himmelOben = himmelObenTag.clone()
    const himmelBild = document.createElement('canvas')
    himmelBild.width = 2; himmelBild.height = 256
    const himmelTextur = new THREE.CanvasTexture(himmelBild)
    himmelTextur.colorSpace = THREE.SRGBColorSpace
    const himmelMalen = () => {
      const x = himmelBild.getContext('2d')!, v = x.createLinearGradient(0, 0, 0, himmelBild.height)
      v.addColorStop(0, `#${himmelOben.getHexString(THREE.SRGBColorSpace)}`)
      v.addColorStop(1, `#${himmel.getHexString(THREE.SRGBColorSpace)}`)
      x.fillStyle = v; x.fillRect(0, 0, himmelBild.width, himmelBild.height)
      himmelTextur.needsUpdate = true
      // die Kuppel der Stufe Schweiz: nachts so viel dunkler wie der Himmel, oben wie der Himmel oben, wenn er dunkler ist als das Hellblau
      if (kuppelStoff) {
        const hell = (c: THREE.Color) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722
        const f = Math.min(1, hell(himmel) / Math.max(1e-6, hell(himmelTag)))
        kuppelStoff.uniforms.horizont.value.set(AUSLAND_HORIZONT).multiplyScalar(f)
        const o = new THREE.Color(AUSLAND_OBEN)
        kuppelStoff.uniforms.oben.value.copy(hell(himmelOben) < hell(o) ? himmelOben : o)
      }
    }
    let kuppelStoff: THREE.ShaderMaterial | null = null
    himmelMalen()
    let durchsicht = false
    const sterne = sternenhimmelBauen()
    szene.add(sterne.punkte)
    szene.add(sterne.sonne)
    // in der Stufe Schweiz ein Himmel nach dem Horizont statt nach dem Bild: hellblau, in das das dunkelgraue Ausland gegen aussen übergeht (Michael, 2026-11-14: «Ausland dunkelgrau weiterziehen und Verlauf gegen oben zu hellblau»)
    kuppelStoff = new THREE.ShaderMaterial({
      uniforms: { horizont: { value: new THREE.Color(AUSLAND_HORIZONT) }, oben: { value: new THREE.Color(AUSLAND_OBEN) } },
      vertexShader: 'varying vec3 vRichtung; void main() { vRichtung = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 horizont; uniform vec3 oben; varying vec3 vRichtung;
        void main() { gl_FragColor = vec4(mix(horizont, oben, smoothstep(${AUSLAND_VERLAUF[0].toFixed(3)}, ${AUSLAND_VERLAUF[1].toFixed(3)}, normalize(vRichtung).y)), 1.0);
        #include <colorspace_fragment>
        }`,
      side: THREE.BackSide, depthTest: false, depthWrite: false, toneMapped: false,
    })
    const kuppel = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), kuppelStoff)
    himmelMalen()
    kuppel.renderOrder = -100
    kuppel.frustumCulled = false
    kuppel.visible = false
    szene.add(kuppel)
    const setzeHimmel = () => {
      szene.background = renderer.xr.isPresenting && durchsicht ? null : kuppel.visible ? null : himmelTextur
    }
    setzeHimmel()
    const kamera = new THREE.PerspectiveCamera(45, el.clientWidth / el.clientHeight, 0.01, 2000)
    const steuerung = new OrbitControls(kamera, renderer.domElement)
    steuerung.enableDamping = true
    // fast waagrecht, damit man auf der Höhe eines Zugs schauen kann (Michael, 2026-11-10: «manchmal wünsche ich mir, dass man auf Höhe des Zuges sein kann
    // wenn er vorbeifährt»; vorher 0,47); unter das Gelände verhindert kameraUnten
    steuerung.maxPolarAngle = Math.PI * 0.495
    // nicht unter das Gelände (kameraUnten, je Stufe gesetzt)
    steuerung.addEventListener('change', () => {
      if (renderer.xr.isPresenting || stehenBild) return
      const unten = wurzel.userData.kameraUnten as ((x: number, z: number) => number) | undefined
      if (!unten) return
      const zu = wurzel.userData.zielUnten as number
      if (steuerung.target.y < zu) steuerung.target.y = zu
      const min = unten(kamera.position.x, kamera.position.z)
      if (kamera.position.y < min) kamera.position.y = min
      // nah am Boden die vordere Schnittebene näher, sonst schneidet sie den Boden vor dem Auge weg
      const ueber = kamera.position.y - (min - KAMERA_UEBER_GELAENDE_KM)
      const nah = Math.max(KAMERA_NAH_MIN_KM, Math.min(KAMERA_NAH_KM, ueber / 2))
      if (Math.abs(nah - kamera.near) > 1e-5) { kamera.near = nah; kamera.updateProjectionMatrix() }
    })
    const himmelLicht = new THREE.HemisphereLight('#ffffff', '#8a8070', 1.6)
    szene.add(himmelLicht)
    const wurzel = new THREE.Group()
    szene.add(wurzel)
    // die Sonne gehört zum Modell: dreht man es in der Brille, kommt sie weiter aus derselben Himmelsrichtung über dem Gelände;
    // mit Schatten (Michael, 2026-10-21: «Sonnen und Schattenzeiten … Realistisch»), die Lage setzt der Effekt zum Sonnenstand
    renderer.shadowMap.enabled = true
    // Höhenlinien und Orte blenden sich von vorne nach hinten ein (Michael, 2026-10-22): eine Ebene quer zum Blick schneidet ab, was
    // noch nicht da ist, und wandert in VERLAUF_S über das Modell; beim Ausblenden rückwärts, hinten zuerst
    renderer.localClippingEnabled = true
    const verlauf = { hoehen: { p: 0, ziel: 0, ebene: new THREE.Plane() }, orte: { p: 0, ziel: 0, ebene: new THREE.Plane() },
                      gipfel: { p: 0, ziel: 0, ebene: new THREE.Plane() } }
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    const sonne = new THREE.DirectionalLight('#ffffff', 1.4)
    const schattenPx = knapp() ? 2048 : 4096
    sonne.shadow.mapSize.setScalar(schattenPx)
    // eine neue Grösse gilt erst mit einer neuen Schattenkarte
    const schattenGroesse = (px: number) => {
      if (sonne.shadow.mapSize.x === px) return
      sonne.shadow.mapSize.setScalar(px); sonne.shadow.map?.dispose(); sonne.shadow.map = null
    }
    // verliert die Grafik ihren Zustand (zu wenig Speicher), steht in der Brille das letzte Bild still vor den Augen: dann die
    // Sitzung beenden und es sagen, statt zu schweigen
    renderer.domElement.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault()
      void renderer.xr.getSession()?.end().catch(() => {})
      setGrafikWeg(true)
    })
    sonne.shadow.bias = -0.0004
    sonne.userData.bleibt = true
    sonne.target.userData.bleibt = true
    wurzel.add(sonne, sonne.target)

    // die Tafel in der Brille: Hinweise und was im Feld liegt
    // je Text eine neue Leinwand: eine Textur ändert ihre Grösse nicht mehr, wenn sie einmal auf der Grafikkarte liegt
    let tafelTextur: THREE.CanvasTexture | null = null
    const tafel = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false }))
    tafel.renderOrder = 5
    tafel.visible = false
    szene.add(tafel)
    const tafelSetzen = (zeilen: string[] | null, ueber?: THREE.Vector3) => {
      if (!zeilen?.length || !renderer.xr.isPresenting) { tafel.visible = false; return }
      const tafelLeinwand = document.createElement('canvas')
      const x = tafelLeinwand.getContext('2d')!, px = 34
      x.font = `bold ${px}px Helvetica, system-ui, sans-serif`
      tafelLeinwand.width = Math.ceil(Math.max(...zeilen.map((z) => x.measureText(z).width))) + 32
      tafelLeinwand.height = zeilen.length * (px + 10) + 22
      x.fillStyle = 'rgba(255,255,255,0.94)'; x.beginPath(); x.roundRect(0, 0, tafelLeinwand.width, tafelLeinwand.height, 14); x.fill()
      zeilen.forEach((z, i) => {
        x.font = `${i === 0 ? 'bold' : 'normal'} ${px}px Helvetica, system-ui, sans-serif`
        x.fillStyle = i === 0 ? KARMIN : '#212121'; x.fillText(z, 16, 12 + px + i * (px + 10))
      })
      tafelTextur?.dispose()
      tafelTextur = new THREE.CanvasTexture(tafelLeinwand)
      tafelTextur.colorSpace = THREE.SRGBColorSpace
      // ein Bild statt eines anderen braucht kein neues Programm der Grafik; nur beim ersten Mal (sonst stockt jeder Wechsel der Tafel)
      const hatteBild = !!tafel.material.map
      tafel.material.map = tafelTextur
      if (!hatteBild) tafel.material.needsUpdate = true
      const h = 0.03 * zeilen.length + 0.015
      tafel.scale.set(h * tafelLeinwand.width / tafelLeinwand.height, h, 1)
      tafel.position.copy(ueber ?? new THREE.Vector3(0, BRILLE_TISCH_M + 0.35, -BRILLE_ABSTAND_M))
      tafel.visible = true
    }

    // Tafel mit den Tasten beim Betreten der Brille, wie in der Modellbahn (Michael, 2026-10-21: «eine Instruktion auf der Brille,
    // welche man manuell schliessen muss»): zwischen Kopf und Modell, sie bleibt, bis man «Schliessen» mit Strahl und Abzug oder
    // A drückt; bis dahin gelten Abzug und Tragen nur für sie
    const anleitung = new THREE.Group()
    anleitung.visible = false
    szene.add(anleitung)
    {
      const c = document.createElement('canvas'), x = c.getContext('2d')!
      c.width = 1024; c.height = 820
      x.fillStyle = 'rgba(255,255,255,0.96)'; x.beginPath(); x.roundRect(0, 0, c.width, c.height, 24); x.fill()
      x.fillStyle = '#212121'; x.font = 'bold 48px Helvetica, system-ui, sans-serif'
      x.fillText(tr('{name}: Tasten', { name: AUF_3DLAND ? tr('3D-Land') : 'Virtuelle Schweiz' }), 48, 84)
      const zeilen: Array<[string, string]> = [
        ['Abzug kurz', 'Feld wählen, nochmals: eintauchen'], ['Abzug auf + oder −', 'an dieser Wand erweitern'],
        ['Abzug halten', 'Modell tragen'], ['Beide Abzüge', 'grösser, kleiner, drehen'],
        ['Thumbstick', 'drehen, heben, senken'], ['Thumbstick drücken', 'Modell zurück an den Anfang'],
        ['Greiftaste', 'eine Stufe zurück'], ['Abzug auf einen Schalter', 'an den Wänden: ein, aus, Zeit der Sonne'],
        ['1 km: Abzug aufs Männchen', 'dort hinstellen, Ich-Blick'], ['Drin: Bogen, Abzug', 'springen; zum Himmel: zurück'],
      ]
      zeilen.forEach(([taste, was], i) => {
        const y = 160 + i * 58
        x.font = 'bold 36px Helvetica, system-ui, sans-serif'; x.fillStyle = KARMIN; x.fillText(tr(taste), 48, y)
        x.font = '36px Helvetica, system-ui, sans-serif'; x.fillStyle = '#212121'; x.fillText(tr(was), 440, y)
      })
      x.font = '30px Helvetica, system-ui, sans-serif'; x.fillStyle = '#767676'
      x.fillText(tr('Ein Modell zum Anschauen, Höhe wie echt.'), 48, 780)
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }))
      sp.scale.set(0.5 * c.width / c.height, 0.5, 1)
      sp.position.set(0, 1.45, -0.75)
      sp.renderOrder = 8
      anleitung.add(sp)
      const kc = document.createElement('canvas'), kx = kc.getContext('2d')!
      kc.width = 360; kc.height = 96
      kx.fillStyle = KARMIN; kx.beginPath(); kx.roundRect(0, 0, kc.width, kc.height, 16); kx.fill()
      kx.fillStyle = '#ffffff'; kx.font = 'bold 48px Helvetica, system-ui, sans-serif'; kx.textAlign = 'center'
      kx.fillText(tr('Schliessen'), kc.width / 2, 64)
      const kt = new THREE.CanvasTexture(kc); kt.colorSpace = THREE.SRGBColorSpace
      const knopf = new THREE.Sprite(new THREE.SpriteMaterial({ map: kt, depthTest: false }))
      knopf.scale.set(0.06 * kc.width / kc.height, 0.06, 1)
      knopf.position.set(0, 1.45 - 0.25 - 0.045, -0.749)
      knopf.renderOrder = 9
      knopf.userData.aktion = () => { anleitung.visible = false }
      anleitung.add(knopf)
    }

    // ein Strahl trifft zuerst die Tafel mit den Tasten, dann die Knöpfe der Sonne und an den Wänden, dann das Gelände
    const strahl = new THREE.Raycaster()
    strahl.camera = kamera
    const treffen = () => {
      if (anleitung.visible) {
        const z = strahl.intersectObjects(anleitung.children.filter((o) => o.userData.aktion), false)[0]
        if (z) (z.object.userData.aktion as () => void)()
        return
      }
      const k = ['knoepfe', 'schalter'].flatMap((n) => wurzel.getObjectByName(n)?.children.filter((o) => o.visible && o.userData.aktion) ?? [])
      const knopf = strahl.intersectObjects(k, false)[0]
      // ein Zug: sein Schild (nur 3dland.ch); sonst verschwindet ein offenes Schild. Ein Zug vor einem Knopf geht vor (in der Brille
      // fährt er oft am Rand, vor der Wand mit den Knöpfen; Michael, 2026-10-26: «dass man den Zug ganz einfach anstrahlen kann»)
      // Schiffe wie Züge (Michael, 2026-10-28); der nähere Treffer gilt, die andere Art verliert ihr Schild
      const fahrzeuge = ['zuege', 'schiffe'].map((n) => wurzel.getObjectByName(n)).filter((g): g is THREE.Object3D => !!g?.visible)
      if (fahrzeuge.length) {
        // der rote Knopf im Schild eines Zugs: in den Führerstand (schildTipp)
        for (const g of fahrzeuge) if ((g.userData.schildTipp as ((r: THREE.Raycaster) => boolean) | undefined)?.(strahl)) return
        const abwahl = (ausser?: THREE.Object3D) => { for (const g of fahrzeuge) if (g !== ausser) (g.userData.abwahl as (() => void) | undefined)?.() }
        let best: { g: THREE.Object3D; z: THREE.Intersection } | null = null
        for (const g of fahrzeuge) {
          const netze = g.children.filter((o): o is THREE.InstancedMesh => o instanceof THREE.InstancedMesh)
          // sie fahren: die Kugel um alle Instanzen jedes Mal neu, sonst trifft der Strahl die alte
          for (const n of netze) n.computeBoundingSphere()
          const z = strahl.intersectObjects(netze, false)[0]
          if (z && z.instanceId !== undefined && (!best || z.distance < best.z.distance)) best = { g, z }
        }
        const wahl = best?.g.userData.wahl as ((netz: THREE.Object3D, i: number) => boolean) | undefined
        if (best && (!knopf || best.z.distance < knopf.distance) && wahl?.(best.z.object, best.z.instanceId!)) { abwahl(best.g); return }
        if (!knopf) {
          // knapp daneben gilt auch: der Zug, dessen Wagen dem Strahl am nächsten liegt, bis ZUG_TIPP_WINKEL, in der Brille weiter
          // (die Hand zittert; Michael, 2026-10-26: «Man kann den Zug schwierig antippen ohne dass es einen neuen roten Kasten … gibt»)
          for (const g of fahrzeuge) {
            const nahe = g.userData.nahe as ((r: THREE.Ray, winkel: number) => boolean) | undefined
            if (nahe?.(strahl.ray, renderer.xr.isPresenting ? ZUG_TIPP_WINKEL_BRILLE : ZUG_TIPP_WINKEL)) { abwahl(g); return }
          }
          abwahl()
        }
      }
      if (knopf) { (knopf.object.userData.aktion as () => void)(); return }
      // ein Auto oder ein Lastwagen: gewählt, darunter «Entfernen» (wenn.auto im Effekt der Autos; nicht in der Brille)
      if (!renderer.xr.isPresenting && wenn.auto?.(strahl.ray)) return
      const boeden = wurzel.getObjectByName('boeden')
      // in der Stufe Schweiz zählt das ausgeblendete Gelände ausserhalb der Grenze nicht (LAND_*)
      const aussen = wurzel.userData.ausserLand as ((x: number, z: number) => boolean) | null | undefined
      const t = boeden ? strahl.intersectObjects(boeden.children, false).find((h) => { const q = wurzel.worldToLocal(h.point.clone()); return !aussen?.(q.x, q.z) }) : undefined
      // auf Augenhöhe stellt ein Tipp ins Gelände an diese Stelle, statt ein Feld zu wählen
      if (t && wenn.zeichnen) { wenn.zeichnen(wurzel.worldToLocal(t.point.clone())); return }
      if (t && wenn.stehen) { wenn.stehen(wurzel.worldToLocal(t.point.clone())); return }
      if (t) wenn.tipp?.(wurzel.worldToLocal(t.point.clone()))
      // neben das Gelände (Himmel, Sockel): die Wahl verschwindet
      else { wenn.daneben?.(); cb.current.abwaehlen() }
    }
    // Brille (Michael, 2026-10-21: «mit der Brille muss das Land irgendwie gepackt und gedreht werden können. Gleich oder ähnlich
    // wie in Taktland»): wie in der Modellbahn trägt ein gehaltener Abzug das Modell, beide ziehen es grösser oder kleiner und
    // drehen es; ein kurzer Abzug wählt mit dem Strahl wie bisher; die Greiftaste geht eine Stufe zurück, der Thumbstick dreht
    // und hebt, Thumbstick drücken stellt das Modell zurück an den Anfang
    const wenn: { tipp: ((p: THREE.Vector3) => void) | null; zurueck: () => void; stehen: ((p: THREE.Vector3) => void) | null; stehenAus: () => void; stehenStart: THREE.Vector3 | null; daneben: (() => void) | null; zeichnen: ((p: THREE.Vector3) => void) | null; auto: ((r: THREE.Ray) => boolean) | null } =
      { tipp: null, zurueck: () => cb.current.zurueck(), stehen: null, stehenAus: () => cb.current.schalten('stehen'), stehenStart: null, daneben: null, zeichnen: null, auto: null }
    let drehung = 0, zoom = 1
    /** Lage des Modells, sobald es getragen oder gehoben wurde; null: auf dem Tisch wie am Anfang */
    let lage: THREE.Vector3 | null = null
    const haelt = new Set<THREE.Object3D>()
    const anfang = new Map<THREE.Object3D, { p: THREE.Vector3; t: number; getragen: boolean }>()
    const handLage = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3())
    const gieren = (o: THREE.Object3D) => {
      const v = new THREE.Vector3(0, 0, -1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()))
      return Math.atan2(-v.x, -v.z)
    }
    // was beim Anfassen galt: Lage der Hand oder der Hände und des Modells
    let griff: { p: THREE.Vector3; gier: number; abstand: number; m: THREE.Vector3; r: number; z: number } | null = null
    const anfassen = () => {
      const h = [...haelt]
      if (!h.length) { griff = null; return }
      lage ??= wurzel.position.clone()
      const [a, b] = h.map(handLage)
      griff = h.length === 1
        ? { p: a, gier: gieren(h[0]), abstand: 0, m: lage.clone(), r: drehung, z: zoom }
        : { p: a.clone().add(b).multiplyScalar(0.5), gier: Math.atan2(b.x - a.x, b.z - a.z), abstand: Math.max(0.02, a.distanceTo(b)),
            m: lage.clone(), r: drehung, z: zoom }
    }
    const controller = [0, 1].map((i) => {
      const c = renderer.xr.getController(i)
      const linie = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]),
        new THREE.LineBasicMaterial({ color: KARMIN }))
      linie.scale.z = 3
      c.add(linie)
      c.addEventListener('selectstart', () => { anfang.set(c, { p: handLage(c), t: performance.now(), getragen: false }) })
      c.addEventListener('selectend', () => {
        const a = anfang.get(c)
        anfang.delete(c)
        if (haelt.delete(c)) { anfassen(); return }
        if (!a || a.getragen) return
        // der Ich-Blick (Michael, 2026-11-10): ein Abzug aufs Männchen stellt einen dorthin, auf den Himmel zurück auf den Tisch
        const z = ziele.get(c)
        if (z?.art === 'himmel' && stehenBrille) { wenn.stehenAus(); return }
        if (z?.art === 'boden') {
          if (stehenBrille) stehenSetzen(z.p)
          else { wenn.stehenStart = z.p.clone(); wenn.stehenAus() }
          return
        }
        // kurz gedrückt: wählen wie bisher
        const m = new THREE.Matrix4().extractRotation(c.matrixWorld)
        strahl.ray.origin.setFromMatrixPosition(c.matrixWorld)
        strahl.ray.direction.set(0, 0, -1).applyMatrix4(m)
        treffen()
      })
      c.addEventListener('squeeze', () => wenn.zurueck())
      szene.add(c)
      return c
    })
    const anfangSetzen = () => { drehung = 0; zoom = 1; lage = null; haelt.clear(); griff = null }
    // Schilder und Knöpfe: auf dem Bildschirm in fester Grösse, in der Brille in Metern
    const sprites = () => ['schilder', 'knoepfe', 'standort', 'hoehen', 'zuege', 'schiffe', 'gewaesser'].flatMap((n) => (wurzel.getObjectByName(n)?.children ?? [])
      .filter((o): o is THREE.Sprite => o instanceof THREE.Sprite))
    const brilleSetzen = () => {
      const breite = (wurzel.userData.weiteKm as number) || 1
      const s = (BRILLE_BREITE_M / breite) * zoom
      wurzel.scale.setScalar(s)
      wurzel.rotation.y = drehung
      if (lage) wurzel.position.copy(lage)
      else wurzel.position.set(0, BRILLE_TISCH_M - ((wurzel.userData.untenY as (() => number) | undefined)?.() ?? 0) * s, -BRILLE_ABSTAND_M)
      for (const sp of sprites()) {
        // auf Augenhöhe in fester Grösse wie auf dem Bildschirm, sonst wären die Schilder in der Ferne winzig
        if (stehenBrille) { sp.material.sizeAttenuation = false; sp.scale.set(sp.userData.b, sp.userData.h, 1); continue }
        sp.material.sizeAttenuation = true
        const v = sp.userData.verhaeltnis as number, m = (sp.userData.brilleM as number | undefined) ?? BRILLE_SCHRIFT_M
        sp.scale.set((m / s) * v, m / s, 1)
      }
      const wh = wurzel.getObjectByName('windhose')
      if (wh) wh.visible = !stehenBrille
    }
    const bildschirmSetzen = () => {
      wurzel.scale.setScalar(1); wurzel.rotation.y = 0; wurzel.position.set(0, 0, 0)
      for (const sp of sprites()) {
        sp.material.sizeAttenuation = false
        sp.scale.set(sp.userData.b, sp.userData.h, 1)
      }
      tafel.visible = false
    }
    renderer.xr.addEventListener('sessionend', () => { if (stehenBrille) { stehenBrille = false; wenn.stehenAus() } inDerBrille = false; setBrilleAn(false); schattenGroesse(schattenPx); bildschirmSetzen(); setzeHimmel(); anleitung.visible = false; kamera.near = 0.01; kamera.updateProjectionMatrix() })
    brilleRef.current = async () => {
      const xr = navigator.xr
      if (!xr) throw new Error(tr('Kein WebXR'))
      durchsicht = await xr.isSessionSupported('immersive-ar').catch(() => false)
      // auf dem Handy gibt es keine Tasten der Brille: ein Knopf «Schliessen» über dem Bild (Michael, 2026-10-25: «Wenn ich XR auf dem
      // Mobile Device anschaue, habe ich keinen Button, um zurückzukehren»), wo der Browser dom-overlay kann
      const ueber = document.createElement('div')
      ueber.style.cssText = 'position:fixed;inset:0;pointer-events:none'
      const zu = document.createElement('button')
      zu.type = 'button'; zu.textContent = tr('✕ Schliessen')
      zu.style.cssText = 'position:absolute;top:max(12px,env(safe-area-inset-top));right:12px;pointer-events:auto;padding:10px 16px;' +
        'border:0;border-radius:8px;background:#5a5a5a;color:#fff;font:700 16px Helvetica,system-ui,sans-serif'
      ueber.appendChild(zu)
      document.body.appendChild(ueber)
      let sitzung: XRSession
      try {
        sitzung = await xr.requestSession(durchsicht ? 'immersive-ar' : 'immersive-vr',
          { optionalFeatures: ['local-floor', 'hand-tracking', 'dom-overlay'], domOverlay: { root: ueber } } as XRSessionInit)
      } catch (e) { ueber.remove(); throw e }
      zu.addEventListener('click', () => { void sitzung.end() })
      // ein Tipp auf den Knopf gilt nicht zugleich als Tipp ins Modell
      ueber.addEventListener('beforexrselect', (ev) => ev.preventDefault())
      sitzung.addEventListener('end', () => ueber.remove())
      // ohne dom-overlay (Brille) bleibt der Knopf weg
      if (!(sitzung as XRSession & { domOverlayState?: unknown }).domOverlayState) ueber.style.display = 'none'
      renderer.xr.setReferenceSpaceType('local-floor')
      kamera.near = 0.01; kamera.updateProjectionMatrix()
      await renderer.xr.setSession(sitzung)
      inDerBrille = true
      setBrilleAn(true)
      schattenGroesse(BRILLE_SCHATTEN_PX)
      anfangSetzen()
      brilleSetzen(); setzeHimmel()
      tafelSetzen(null)
      // die Tafel mit den Tasten der Brille nur mit Brille; auf dem Handy (Bildschirm als Eingabe) gibt es diese Tasten nicht
      anleitung.visible = sitzung.interactionMode !== 'screen-space'
    }
    const OBEN = new THREE.Vector3(0, 1, 0)
    const stickGedrueckt = new Set<string>()
    let verlaufZeit = performance.now()
    const mitte = new THREE.Vector3(), blick = new THREE.Vector3(), auf = new THREE.Vector3()
    const verlaufSetzen = () => {
      const jetzt = performance.now(), dt = Math.min(0.1, (jetzt - verlaufZeit) / 1000)
      verlaufZeit = jetzt
      const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : kamera
      wurzel.getWorldPosition(mitte)
      blick.setFromMatrixPosition(cam.matrixWorld).sub(mitte).setY(0)
      if (blick.lengthSq() < 1e-12) blick.set(0, 0, 1)
      blick.normalize()
      // halbe Diagonale des Modells in der Welt, etwas mehr, damit am Anfang nichts und am Ende alles zu sehen ist
      const R = ((wurzel.userData.weiteKm as number) || 1) * wurzel.scale.x * 0.75
      for (const [name, v] of Object.entries(verlauf)) {
        v.p = v.ziel > v.p ? Math.min(v.ziel, v.p + dt / VERLAUF_S) : Math.max(v.ziel, v.p - dt / VERLAUF_S)
        const e = v.p * v.p * (3 - 2 * v.p), s = -R + 2 * R * e
        v.ebene.set(blick, s - blick.dot(mitte))
        const g = wurzel.getObjectByName(name)
        if (g) g.visible = v.p > 0
        // die Schilder der Orte und Gipfel einzeln, je nachdem, ob die Ebene schon über sie hinweg ist
        for (const sp of wurzel.getObjectByName('schilder')?.children ?? []) {
          if (sp.userData.art === name) sp.visible = v.p > 0 && sp.userData.gezeigt !== false && v.ebene.distanceToPoint(sp.getWorldPosition(auf)) >= 0
        }
      }
      // in der Brille weniger Last (Michael, 2026-10-22: Höhen und Bäume zusammen «etwas zu viel»): Bäume ohne eigenen Schatten
      const brille = renderer.xr.isPresenting
      for (const o of wurzel.getObjectByName('baeume')?.children ?? []) o.castShadow = !brille
    }
    // auf Augenhöhe (Michael, 2026-11-10: Vorschlag «Auf Augenhöhe stehen … und sich umschauen», «Icon mit Männchen», alle Geräte): auf dem
    // Bildschirm steht die Kamera STEHEN_AUGE_M über dem Gelände und dreht sich um sich selbst, ein Tipp ins Gelände stellt dorthin, am Computer
    // gehen Pfeiltasten oder W, A, S, D; in der Brille ist das Modell in Originalgrösse um einen herum, die Stelle unter den Füssen
    let stehenBild: { pos: THREE.Vector3; ziel: THREE.Vector3; min: number; max: number; polarMax: number; polarMin: number; dreh: number; near: number } | null = null
    let stehenBrille = false
    const tasten = new Set<string>()
    const tasteRunter = (ev: KeyboardEvent) => { if (stehenBild && !(ev.target instanceof HTMLInputElement)) tasten.add(ev.key.toLowerCase()) }
    const tasteHoch = (ev: KeyboardEvent) => { tasten.delete(ev.key.toLowerCase()) }
    addEventListener('keydown', tasteRunter); addEventListener('keyup', tasteHoch)
    const bodenY = (x: number, z: number) => (wurzel.userData.bodenY as ((x: number, z: number) => number) | undefined)?.(x, z) ?? 0
    const stehenSetzen = (p: THREE.Vector3 | null) => {
      if (renderer.xr.isPresenting) {
        if (!p) { if (!stehenBrille) return; stehenBrille = false; kamera.near = 0.01; kamera.far = 2000; kamera.updateProjectionMatrix(); anfangSetzen(); return }
        const kopf = renderer.xr.getCamera().getWorldPosition(new THREE.Vector3())
        const breite = (wurzel.userData.weiteKm as number) || 1, s = 1000
        zoom = s / (BRILLE_BREITE_M / breite)
        const boden = new THREE.Vector3(p.x, bodenY(p.x, p.z), p.z).multiplyScalar(s).applyAxisAngle(OBEN, drehung)
        lage = new THREE.Vector3(kopf.x, 0, kopf.z).sub(boden)
        haelt.clear(); griff = null; stehenBrille = true
        kamera.near = 0.05; kamera.far = 40000; kamera.updateProjectionMatrix()
        return
      }
      if (!p) {
        if (stehenBild) {
          kamera.position.copy(stehenBild.pos); steuerung.target.copy(stehenBild.ziel)
          steuerung.minDistance = stehenBild.min; steuerung.maxDistance = stehenBild.max
          steuerung.maxPolarAngle = stehenBild.polarMax; steuerung.minPolarAngle = stehenBild.polarMin; steuerung.rotateSpeed = stehenBild.dreh
          steuerung.enableZoom = true; steuerung.enablePan = true
          kamera.near = stehenBild.near; kamera.updateProjectionMatrix(); stehenBild = null; steuerung.update()
        }
        tasten.clear(); return
      }
      // die Blickrichtung bleibt, nur waagrecht
      const richtung = steuerung.target.clone().sub(kamera.position).setY(0)
      if (richtung.lengthSq() < 1e-12) richtung.set(0, 0, -1)
      richtung.normalize()
      stehenBild ??= { pos: kamera.position.clone(), ziel: steuerung.target.clone(), min: steuerung.minDistance, max: steuerung.maxDistance,
        polarMax: steuerung.maxPolarAngle, polarMin: steuerung.minPolarAngle, dreh: steuerung.rotateSpeed, near: kamera.near }
      const auge = new THREE.Vector3(p.x, bodenY(p.x, p.z) + STEHEN_AUGE_M / 1000, p.z)
      steuerung.target.copy(auge)
      kamera.position.copy(auge).addScaledVector(richtung, -STEHEN_DREH_KM)
      steuerung.minDistance = steuerung.maxDistance = STEHEN_DREH_KM
      steuerung.maxPolarAngle = Math.PI * 0.95; steuerung.minPolarAngle = Math.PI * 0.05; steuerung.rotateSpeed = -0.4
      steuerung.enableZoom = false; steuerung.enablePan = false
      kamera.near = STEHEN_NAH_KM; kamera.updateProjectionMatrix(); steuerung.update()
    }
    let gehenZeit = performance.now()
    const gehen = () => {
      const jetzt = performance.now(), dt = Math.min(0.1, (jetzt - gehenZeit) / 1000)
      gehenZeit = jetzt
      if (!stehenBild || renderer.xr.isPresenting || !tasten.size) return
      const vor = steuerung.target.clone().sub(kamera.position).setY(0).normalize(), quer = new THREE.Vector3(-vor.z, 0, vor.x)
      const v = new THREE.Vector3()
      if (tasten.has('arrowup') || tasten.has('w')) v.add(vor)
      if (tasten.has('arrowdown') || tasten.has('s')) v.sub(vor)
      if (tasten.has('arrowright') || tasten.has('d')) v.add(quer)
      if (tasten.has('arrowleft') || tasten.has('a')) v.sub(quer)
      if (v.lengthSq() < 1e-9) return
      v.normalize().multiplyScalar((STEHEN_GEHEN_MS * (tasten.has('shift') ? 10 : 1) * dt) / 1000)
      const ziel = steuerung.target.clone().add(v)
      ziel.y = bodenY(ziel.x, ziel.z) + STEHEN_AUGE_M / 1000
      const um = ziel.clone().sub(steuerung.target)
      steuerung.target.copy(ziel); kamera.position.add(um); steuerung.update()
    }
    // Ich-Blick in der Brille (Michael, 2026-11-10: «bitte kein Knopf sondern beim 1km Ausschnitt … irgendwo (ausser Gewässer) anstrahlen und es erscheint
    // ein Männchen am Ziel. Klickt man mit den Abzügen … ist man dort in der 1 Person Ansicht. Übliches Bewegen mit Bogen … Zurück muss auf den Himmel
    // gezielt und gedrückt werden»): auf dem Tisch im Feld von 1 km zeigt der Strahl ein Männchen auf dem Gelände, wo nichts anderes getroffen wird
    // und kein Gewässer ist; drin zeigt ein Bogen, wohin man springt; steiler als ICH_HIMMEL_GRAD nach oben gilt als Himmel
    type Ziel = { art: 'boden'; p: THREE.Vector3; bogen?: THREE.Vector3[] } | { art: 'himmel' }
    const ziele = new Map<THREE.Object3D, Ziel | null>()
    const maennchenStoff = new THREE.MeshBasicMaterial({ color: KARMIN, transparent: true, opacity: 0.85, depthTest: false })
    const maennchenBauen = () => {
      const g = new THREE.Group()
      const koerper = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.62, 12), maennchenStoff); koerper.position.y = 0.95
      const kopf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), maennchenStoff); kopf.position.y = 1.42
      const beine = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.64, 10), maennchenStoff); beine.position.y = 0.32
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 32).rotateX(-Math.PI / 2), maennchenStoff); ring.position.y = 0.01
      for (const o of [koerper, kopf, beine, ring]) { o.renderOrder = 20; g.add(o) }
      g.visible = false; szene.add(g)
      return g
    }
    const bogenBauen = () => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: ICH_BOGEN_PUNKTE }, () => new THREE.Vector3())),
        new THREE.LineBasicMaterial({ color: KARMIN, transparent: true, opacity: 0.9, depthTest: false }))
      l.frustumCulled = false; l.renderOrder = 20; l.visible = false; szene.add(l)
      return l
    }
    const zielBilder = [0, 1].map(() => ({ mann: maennchenBauen(), bogen: bogenBauen() }))
    const wasser = (p: THREE.Vector3) => !!(wurzel.userData.wasserBei as ((x: number, z: number) => boolean) | undefined)?.(p.x, p.z)
    /** wo ein Strahl (Welt) das Gelände im Modell trifft, als Punkt im Modell; dem Strahl entlang die Höhe des Geländes alle 2 m abgetastet
     *  (schneller als jedes Dreieck des Geländes zu prüfen) */
    const bodenTreffer = (o: THREE.Vector3, d: THREE.Vector3): THREE.Vector3 | null => {
      const oL = wurzel.worldToLocal(o.clone()), dL = d.clone().transformDirection(new THREE.Matrix4().copy(wurzel.matrixWorld).invert())
      const drin = wurzel.userData.drinBei as ((x: number, z: number) => boolean) | undefined
      const weite = ((wurzel.userData.weiteKm as number) || 1) * 3, schritt = Math.max(ICH_TASTEN_KM, ((wurzel.userData.weiteKm as number) || 1) / 500)
      const p = new THREE.Vector3()
      for (let t = 0; t < weite; t += schritt) {
        p.copy(oL).addScaledVector(dL, t)
        if (drin && !drin(p.x, p.z)) continue
        if (p.y <= bodenY(p.x, p.z)) {
          // zwischen dem letzten Schritt und diesem genauer
          let a = t - schritt, b2 = t
          for (let i = 0; i < 8; i++) { const m = (a + b2) / 2; p.copy(oL).addScaledVector(dL, m); if (p.y <= bodenY(p.x, p.z)) b2 = m; else a = m }
          p.copy(oL).addScaledVector(dL, b2); p.y = bodenY(p.x, p.z)
          return p
        }
      }
      return null
    }
    const zielen = (c: THREE.Object3D): Ziel | null => {
      if (anleitung.visible || haelt.size) return null
      const o = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld)
      const d = new THREE.Vector3(0, 0, -1).applyMatrix4(new THREE.Matrix4().extractRotation(c.matrixWorld)).normalize()
      if (stehenBrille) {
        if (d.y > Math.sin(ICH_HIMMEL_GRAD * Math.PI / 180)) return { art: 'himmel' }
        // der Bogen eines Wurfs, bis er das Gelände trifft
        const v = d.clone().multiplyScalar(ICH_BOGEN_MS), punkte: THREE.Vector3[] = [o.clone()]
        const l = new THREE.Vector3()
        for (let i = 1; i < 200; i++) {
          const t = i * 0.03, w = o.clone().addScaledVector(v, t); w.y -= 4.9 * t * t
          punkte.push(w)
          wurzel.worldToLocal(l.copy(w))
          if (l.y <= bodenY(l.x, l.z)) {
            const drin = wurzel.userData.drinBei as ((x: number, z: number) => boolean) | undefined
            if (drin && !drin(l.x, l.z)) return null
            l.y = bodenY(l.x, l.z); return wasser(l) ? null : { art: 'boden', p: l.clone(), bogen: punkte }
          }
        }
        return null
      }
      if (wurzel.userData.stufe !== 'nah') return null
      strahl.ray.origin.copy(o); strahl.ray.direction.copy(d)
      const knoepfe = ['knoepfe', 'schalter'].flatMap((n) => wurzel.getObjectByName(n)?.children.filter((x) => x.visible && x.userData.aktion) ?? [])
      if (strahl.intersectObjects(knoepfe, false)[0]) return null
      for (const g of ['zuege', 'schiffe'].map((n) => wurzel.getObjectByName(n)).filter((x): x is THREE.Object3D => !!x?.visible)) {
        if ((g.userData.nahe as ((r: THREE.Ray, w: number) => boolean) | undefined)?.(strahl.ray, ZUG_TIPP_WINKEL_BRILLE)) return null
      }
      const p = bodenTreffer(o, d)
      return !p || wasser(p) ? null : { art: 'boden', p }
    }
    const zielZeigen = () => {
      controller.forEach((c, i) => {
        const z = renderer.xr.isPresenting ? zielen(c) : null
        ziele.set(c, z)
        const { mann, bogen } = zielBilder[i]
        mann.visible = z?.art === 'boden'
        bogen.visible = z?.art === 'boden' && !!z.bogen
        // der rote Strahl des Controllers nur, wo kein Bogen ist
        const linie = c.children[0]; if (linie) linie.visible = !bogen.visible
        if (z?.art !== 'boden') return
        mann.position.copy(wurzel.localToWorld(z.p.clone()))
        // auf dem Tisch 6 cm hoch, drin in Lebensgrösse
        mann.scale.setScalar(stehenBrille ? 1 : ICH_MANN_TISCH_M / 1.55)
        if (z.bogen) {
          const pos = bogen.geometry.attributes.position as THREE.BufferAttribute
          for (let j = 0; j < ICH_BOGEN_PUNKTE; j++) {
            const q = z.bogen[Math.min(z.bogen.length - 1, Math.round((j / (ICH_BOGEN_PUNKTE - 1)) * (z.bogen.length - 1)))]
            pos.setXYZ(j, q.x, q.y, q.z)
          }
          pos.needsUpdate = true
        }
      })
    }
    // zu zweit (Michael, 2026-11-10, Vorschlag 13): die eigene Lage für die anderen; auf dem Bildschirm zeigt die Maus aufs Gelände (alle 0,15 s
    // gesucht), ohne Maus die Mitte des Blicks; in der Brille der Strahl eines Controllers
    let maus: THREE.Vector3 | null = null, mausZeit = 0
    const mausZeigt = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse' || performance.now() - mausZeit < 150) return
      mausZeit = performance.now()
      const r = renderer.domElement.getBoundingClientRect()
      const ndc = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1)
      const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, kamera)
      maus = bodenTreffer(ray.ray.origin, ray.ray.direction)
    }
    renderer.domElement.addEventListener('pointermove', mausZeigt)
    renderer.domElement.addEventListener('pointerleave', () => { maus = null })
    const lageJetzt = () => {
      if (renderer.xr.isPresenting) {
        const cam = renderer.xr.getCamera(), kopfW = cam.getWorldPosition(new THREE.Vector3())
        const vor = kopfW.clone().add(new THREE.Vector3(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion())))
        let zeigt: THREE.Vector3 | null = null
        for (const c of controller) {
          const o = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld)
          if (o.lengthSq() === 0) continue
          zeigt = bodenTreffer(o, new THREE.Vector3(0, 0, -1).applyMatrix4(new THREE.Matrix4().extractRotation(c.matrixWorld)).normalize())
          if (zeigt) break
        }
        return { kopf: wurzel.worldToLocal(kopfW.clone()), blick: wurzel.worldToLocal(vor), zeigt, brille: true }
      }
      return { kopf: kamera.position.clone(), blick: steuerung.target.clone(), zeigt: maus?.clone() ?? null, brille: false }
    }
    // nur in einer Testfassung: zielen wie ein Controller an der Stelle der Kamera mit ihrem Blick
    if (import.meta.env.VITE_S3D_TEST) {
      ;(window as unknown as { s3dZiel: unknown }).s3dZiel = (dx = 0, dy = 0) => {
        const c = new THREE.Object3D(); c.position.copy(kamera.position)
        c.lookAt(steuerung.target.clone().add(new THREE.Vector3(dx, dy, 0))); c.rotateY(Math.PI); c.updateMatrixWorld()
        const z = zielen(c)
        if (!z) return null
        if (z.art === 'himmel') return 'himmel'
        const l = wurzel.userData.lage as { cE: number; cN: number }
        return { e: Math.round(l.cE + z.p.x * 1000), n: Math.round(l.cN - z.p.z * 1000), wasser: wasser(z.p), ziel: steuerung.target.toArray().map((v) => Math.round(v * 1000)) }
      }
      ;(window as unknown as { s3dWasser: unknown }).s3dWasser = (e: number, n: number) => {
        const l = wurzel.userData.lage as { cE: number; cN: number }
        return wasser(new THREE.Vector3((e - l.cE) / 1000, 0, -(n - l.cN) / 1000))
      }
    }
    const jeBild: Array<() => void> = [gehen, zielZeigen, () => {
      if (!renderer.xr.isPresenting) return
      const sitzung = renderer.xr.getSession()
      // ein Abzug gilt als gehalten, sobald die Hand 3 cm weiter ist oder er 0,4 s gedrückt bleibt (Grenzen gewählt); auf Augenhöhe trägt er nicht
      for (const [c, a] of anfang) {
        if (a.getragen || anleitung.visible || stehenBrille || (handLage(c).distanceTo(a.p) < 0.03 && performance.now() - a.t < 400)) continue
        a.getragen = true
        haelt.add(c); anfassen()
      }
      const h = [...haelt]
      if (griff && lage && h.length === 1) {
        const p = handLage(h[0]), d = gieren(h[0]) - griff.gier
        lage.copy(p).add(griff.m.clone().sub(griff.p).applyAxisAngle(OBEN, d))
        drehung = griff.r + d
      } else if (griff && lage && h.length === 2) {
        const [a, b] = h.map(handLage)
        zoom = Math.min(8, Math.max(0.25, griff.z * (a.distanceTo(b) / griff.abstand)))
        const d = Math.atan2(b.x - a.x, b.z - a.z) - griff.gier
        lage.copy(a).add(b).multiplyScalar(0.5)
          .add(griff.m.clone().sub(griff.p).multiplyScalar(zoom / griff.z).applyAxisAngle(OBEN, d))
        drehung = griff.r + d
      }
      for (const q of sitzung?.inputSources ?? []) {
        const a = q.gamepad?.axes
        // A (rechts, Knopf 4 der Quest) schliesst die Tafel mit den Tasten
        if (anleitung.visible && q.handedness === 'right' && q.gamepad?.buttons[4]?.pressed) anleitung.visible = false
        const knopf = q.gamepad?.buttons[3]?.pressed ?? false
        if (knopf && !stickGedrueckt.has(q.handedness)) { if (stehenBrille) wenn.stehenAus(); else anfangSetzen() }
        if (knopf) stickGedrueckt.add(q.handedness); else stickGedrueckt.delete(q.handedness)
        // auf Augenhöhe: der Thumbstick geht vor und zurück und dreht um den Kopf
        if (stehenBrille && a && a.length >= 4 && lage) {
          const dt = 1 / 72, kopf = renderer.xr.getCamera().getWorldPosition(new THREE.Vector3())
          const vor = new THREE.Vector3(0, 0, -1).applyQuaternion(renderer.xr.getCamera().getWorldQuaternion(new THREE.Quaternion())).setY(0)
          if (vor.lengthSq() > 1e-6 && Math.abs(a[3]) > 0.2) lage.addScaledVector(vor.normalize(), a[3] * STEHEN_GEHEN_MS * dt)
          if (Math.abs(a[2]) > 0.2) {
            const d = -a[2] * STEHEN_DREHEN_RS * dt
            lage.sub(kopf).applyAxisAngle(OBEN, d).add(kopf); drehung += d
          }
          continue
        }
        if (!a || a.length < 4 || griff) continue
        if (Math.abs(a[2]) > 0.2) drehung -= a[2] * 0.03
        if (Math.abs(a[3]) > 0.2) { lage ??= wurzel.position.clone(); lage.y = Math.max(0.1, Math.min(2.2, lage.y - a[3] * 0.006)) }
      }
      brilleSetzen()
    }]
    jeBild.push(verlaufSetzen)
    // die Sterne um das Auge, gedreht wie das Modell (die Himmelsrichtungen gehören zu ihm, wie die Sonne)
    // die Sonne auch über der dunklen Kuppel der Stufe Schweiz, nicht im Durchblick der Brille
    jeBild.push(() => sterne.schritt(renderer.xr.isPresenting ? renderer.xr.getCamera() : kamera, wurzel, !!szene.background, !!szene.background || kuppel.visible))
    kern.current = { renderer, szene, kamera, steuerung, wurzel, inBrille: () => renderer.xr.isPresenting, setzeHimmel, himmel, himmelTag, himmelOben, himmelObenTag, himmelMalen, sterne, jeBild, wenn, stehenSetzen, lageJetzt, tafel, tafelSetzen,
                     sonne, himmelLicht, anfangSetzen, verlauf }

    const groesse = () => {
      if (renderer.xr.isPresenting) return
      renderer.setSize(el.clientWidth, el.clientHeight)
      kamera.aspect = el.clientWidth / Math.max(1, el.clientHeight); kamera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(groesse)
    ro.observe(el)
    // Tippen wählt, Ziehen dreht
    let unten: { x: number; y: number; t: number } | null = null
    const runter = (ev: PointerEvent) => { unten = { x: ev.clientX, y: ev.clientY, t: performance.now() } }
    const hoch = (ev: PointerEvent) => {
      const u = unten; unten = null
      if (!u || Math.hypot(ev.clientX - u.x, ev.clientY - u.y) > 8 || performance.now() - u.t > 500) return
      const r = renderer.domElement.getBoundingClientRect()
      strahl.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), kamera)
      treffen()
    }
    // nur in einer Testfassung (VITE_S3D_TEST): wo die Knöpfe im Bild liegen
    if (import.meta.env.VITE_S3D_TEST) {
      (window as unknown as { s3dSchalter: unknown }).s3dSchalter = () => (wurzel.getObjectByName('schalter')?.children ?? [])
        .filter((o) => o.visible).map((o) => {
          const p = o.getWorldPosition(new THREE.Vector3()), v = p.clone().project(kamera), r = renderer.domElement.getBoundingClientRect()
          return { text: o.userData.text, p: p.toArray(), x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }
        });
      ;(window as unknown as { s3dBaeume: unknown }).s3dBaeume = () => ({ wind: BAUM_WIND.uWind.value, richtung: BAUM_WIND.uRichtung.value.toArray(),
        netze: (wurzel.getObjectByName('baeume')?.children ?? []).map((o) => (o as THREE.InstancedMesh).count), kamera: kamera.position.toArray(), ziel: steuerung.target.toArray() })
      ;(window as unknown as { s3dAndere: unknown }).s3dAndere = () => (wurzel.getObjectByName('andere')?.children ?? []).map((g) => {
        const kopf = g.getObjectByName('kopf')!, v = kopf.getWorldPosition(new THREE.Vector3()).project(kamera)
        return { x: Math.round(v.x * 100) / 100, y: Math.round(v.y * 100) / 100, r: kopf.scale.x }
      })
      ;(window as unknown as { s3dZumMond: unknown }).s3dZumMond = () => {
        const m = sterne.punkte.children[0], dir = m.getWorldPosition(new THREE.Vector3()).sub(kamera.position).normalize()
        kamera.position.copy(steuerung.target).addScaledVector(dir, -STEHEN_DREH_KM); steuerung.update()
        return [m.visible, sterne.punkte.visible, dir.y]
      }
      ;(window as unknown as { s3dZurSonne: unknown }).s3dZurSonne = () => {
        const m = sterne.sonne
        sterne.schritt(kamera, wurzel, !!szene.background, true)
        const dir = m.position.clone().sub(kamera.position).normalize(), ab = kamera.position.distanceTo(steuerung.target)
        kamera.position.copy(steuerung.target).addScaledVector(dir, -ab); steuerung.update()
        return [m.visible, dir.y]
      }
      ;(window as unknown as { s3dProgramme: unknown }).s3dProgramme = () => (renderer.info.programs ?? []).map((q) => `${q.name}#${q.usedTimes}`);
      // die Kamera auf eine Stelle (LV95, m ü. M.) richten, aus abstandM, von Richtung (Grad ab Osten) und Höhe (Grad über dem Horizont)
      (window as unknown as { s3dBlick: unknown }).s3dBlick = (e: number, n: number, h: number, abstandM: number, richtung: number, hoehe: number) => {
        const l = wurzel.userData.lage as { cE: number; cN: number }, d = abstandM / 1000, r = richtung * Math.PI / 180, w = hoehe * Math.PI / 180
        const ziel = new THREE.Vector3((e - l.cE) / 1000, h / 1000, -(n - l.cN) / 1000)
        steuerung.target.copy(ziel)
        kamera.position.set(ziel.x + Math.cos(r) * Math.cos(w) * d, ziel.y + Math.sin(w) * d, ziel.z - Math.sin(r) * Math.cos(w) * d)
        kamera.near = d / 50; kamera.updateProjectionMatrix(); steuerung.update()
      };
      (window as unknown as { s3dLicht: unknown }).s3dLicht = () => { const o = wurzel.getObjectByName('strassenlicht') as THREE.InstancedMesh | undefined; return o ? [o.count, o.visible, (o.material as THREE.MeshBasicMaterial).opacity] : null };
      (window as unknown as { s3dInfo: unknown }).s3dInfo = () => ({ programme: renderer.info.programs?.length, ...renderer.info.render, ...renderer.info.memory });
      (window as unknown as { s3dKnoepfe: unknown }).s3dKnoepfe = () => {
        const r = renderer.domElement.getBoundingClientRect()
        return (wurzel.getObjectByName('knoepfe')?.children ?? []).filter((o) => o.visible).map((o) => {
          const v = o.getWorldPosition(new THREE.Vector3()).project(kamera)
          return { seite: o.userData.seite, plus: o.userData.plus, x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }
        })
      }
    }
    renderer.domElement.addEventListener('pointerdown', runter)
    renderer.domElement.addEventListener('pointerup', hoch)
    // die Knöpfe nur an den Wänden, die zur Kamera schauen; die hinteren verdeckt das Modell
    const auge = new THREE.Vector3()
    const knoepfeZeigen = () => {
      const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : kamera
      wurzel.worldToLocal(auge.setFromMatrixPosition(cam.matrixWorld))
      for (const o of wurzel.getObjectByName('knoepfe')?.children ?? []) o.visible = auge.clone().sub(o.position).dot(o.userData.nach as THREE.Vector3) > 0
      // die Zahlen an den Höhenlinien; die Schalter an den Wänden gibt es seit 2026-11-14 nur noch in der Brille (auf dem Bildschirm 2026-10-22 bis 2026-11-13)
      for (const o of wurzel.getObjectByName('hoehen')?.children ?? []) {
        if (o instanceof THREE.Sprite) o.visible = auge.clone().sub(o.position).dot(o.userData.nach as THREE.Vector3) > 0
      }
      for (const o of wurzel.getObjectByName('schalter')?.children ?? []) {
        o.visible = auge.clone().sub(o.position).dot(o.userData.nach as THREE.Vector3) > 0
      }
    }
    const aufloesung = new THREE.Vector2()
    renderer.setAnimationLoop(() => {
      // die Kuppel und das Ausland nur in der Stufe Schweiz und nicht in der Brille
      const ausland = wurzel.getObjectByName('ausland')
      const kuppelJetzt = !!ausland && !renderer.xr.isPresenting
      if (ausland) {
        ausland.visible = kuppelJetzt;
        // nachts so dunkel wie die Kuppel
        ((ausland as THREE.Mesh).material as THREE.MeshBasicMaterial).color.copy(kuppelStoff!.uniforms.horizont.value)
      }
      if (kuppel.visible !== kuppelJetzt) { kuppel.visible = kuppelJetzt; setzeHimmel() }
      const platte = wurzel.getObjectByName('platte')
      if (platte) platte.visible = renderer.xr.isPresenting
      if (kuppelJetzt) kuppel.position.copy(renderer.xr.isPresenting ? renderer.xr.getCamera().position : kamera.position)
      for (const f of jeBild) f()
      knoepfeZeigen()
      renderer.getSize(aufloesung)
      for (const name of ['hoehen', 'wanderwege', 'orte', 'gipfel', 'strichlinie']) {
        for (const o of wurzel.getObjectByName(name)?.children ?? []) {
          ((o as LineSegments2).material as LineMaterial).resolution?.copy(aufloesung)
          // der helle Rand der Masten hängt am Mast
          for (const c of o.children) ((c as LineSegments2).material as LineMaterial).resolution?.copy(aufloesung)
        }
      }
      if (!renderer.xr.isPresenting) steuerung.update()
      renderer.render(szene, kamera)
    })
    return () => {
      renderer.setAnimationLoop(null)
      void renderer.xr.getSession()?.end().catch(() => {})
      ro.disconnect()
      removeEventListener('keydown', tasteRunter); removeEventListener('keyup', tasteHoch)
      renderer.domElement.removeEventListener('pointermove', mausZeigt)
      steuerung.dispose()
      renderer.domElement.removeEventListener('pointerdown', runter)
      renderer.domElement.removeEventListener('pointerup', hoch)
      for (const c of controller) szene.remove(c)
      tafelTextur?.dispose()
      renderer.dispose()
      el.removeChild(renderer.domElement)
      kern.current = null
      brilleRef.current = null
    }
  }, [brilleRef])

  // je Stufe: das Gelände, der Sockel, die Höhenlinien, die Namen, die Knöpfe und der Kasten des gewählten Felds
  useEffect(() => {
    const k = kern.current
    if (!k) return
    const { renderer, kamera, steuerung, wurzel } = k
    const teile = [...b.teile].map(([schluessel, g]) => {
      const [di, dj] = schluessel.split('_').map(Number)
      return { di, dj, g }
    })
    // das Rechteck aller Stücke, gemessen an den Mitten der äussersten Felder
    const rand = (g: Gelaende) => {
      const { ost, nord, m, breite, hoehe } = g.raster
      return { e0: ost + m / 2, e1: ost + (breite - 0.5) * m, n0: nord - (hoehe - 0.5) * m, n1: nord - m / 2 }
    }
    const r = teile.map((t) => rand(t.g))
    const E0 = Math.min(...r.map((x) => x.e0)), E1 = Math.max(...r.map((x) => x.e1))
    const N0 = Math.min(...r.map((x) => x.n0)), N1 = Math.max(...r.map((x) => x.n1))
    const weite = Math.max(E1 - E0, N1 - N0)
    const cE = (E0 + E1) / 2, cN = (N0 + N1) / 2
    const X = (e: number) => (e - cE) / 1000, Z = (n: number) => -(n - cN) / 1000
    const Y = (z: number) => z / 1000
    wurzel.userData.weiteKm = weite / 1000
    wurzel.userData.lage = { cE, cN }
    let leer = Infinity, hoechst = -Infinity, mittel = 0, zahl = 0
    // die Höhe des Sockels nach der Oberfläche, über Seen nach dem Spiegel, nicht nach dem Grund (Michael, 2026-10-25: «Die Tiefe
    // des Modells soll durch die Seen nicht höher als vorher sein»)
    for (const { g } of teile) {
      for (let q = 0; q < g.h.length; q++) {
        const w = g.wasser?.[q]
        const z = w !== undefined && !Number.isNaN(w) ? Math.max(g.h[q], w) : g.h[q]
        if (z === KEINE_HOEHE) continue
        if (z < leer) leer = z
        if (z > hoechst) hoechst = z
        if (q % 7 === 0) { mittel += z; zahl++ }
      }
    }
    const tief = leer === Infinity ? 0 : leer
    mittel = zahl ? mittel / zahl : tief
    const weiteKm = weite / 1000
    const wand = weiteKm * SOCKEL_WAND, platte = weiteKm * SOCKEL_PLATTE, ueber = weiteKm * SOCKEL_UEBERSTAND
    const boden = tief - wand * 1000 * 0.98
    // mit «Sonne» an ist der Sockel um das Band für die Zeit höher (sockelTiefer, unten)
    let zeitBand = sonneFuerSockel.current ? wand * SOCKEL_ZEIT : 0
    // in der Brille steht der Sockel auf dem Tisch
    wurzel.userData.untenY = () => Y(tief) - wand - zeitBand - platte
    // die Kamera nie unter dem Gelände und nie tiefer als sein tiefster Punkt (Michael, 2026-11-06: «Man soll die "Welt" nicht von unten
    // sehen können. Bringt kein Mehrwert»): über dem Modell mindestens KAMERA_UEBER_GELAENDE_KM über dem Gelände, daneben nicht unter
    // den tiefsten Punkt; das Ziel nie unter den tiefsten Punkt
    wurzel.userData.kameraUnten = (x: number, z: number) => {
      const e = cE + x * 1000, n = cN - z * 1000
      const drin = e >= E0 && e <= E1 && n >= N0 && n <= N1
      return drin ? Math.max(Y(tief), Y(bestandHoehe(b, e, n)) + KAMERA_UEBER_GELAENDE_KM) : Y(tief)
    }
    wurzel.userData.zielUnten = Y(tief)
    wurzel.userData.drinBei = (x: number, z: number) => {
      const e = cE + x * 1000, n = cN - z * 1000
      return e >= E0 && e <= E1 && n >= N0 && n <= N1
    }
    // der Boden für die Augenhöhe: das Gelände, daneben der tiefste Punkt
    wurzel.userData.bodenY = (x: number, z: number) => {
      const e = cE + x * 1000, n = cN - z * 1000
      const h = e >= E0 && e <= E1 && n >= N0 && n <= N1 ? bestandHoehe(b, e, n) : NaN
      return Number.isFinite(h) ? Y(h) : Y(tief)
    }
    if (!renderer.xr.isPresenting) {
      // auch über kleinen Feldern bis zu den hohen Wolken (bis 12 km über Meer)
      kamera.far = Math.max(weite / 1000 * 6, 16); kamera.updateProjectionMatrix()
      // so weit weg, dass das ganze Modell mit dem Sockel ins Bild passt, auch im Hochformat
      const halbeSicht = Math.atan(Math.tan((kamera.fov * Math.PI) / 360) * Math.min(1, kamera.aspect))
      // schräg von Südwesten, der Blick nach Nordosten (Michael, 2026-10-19): so sieht man zwei Seiten des Sockels (die Diagonale
      // ist 1,41-mal so breit); x zeigt nach Osten, z nach Süden
      if (stufe === 'schweiz') {
        // näher, auf das westliche Mittelland und die Berner und Walliser Alpen (Michael, 2026-11-15, Bildschirmfoto: «So soll der Startausschnitt
        // sein»): Ziel, Breite im Bild, Höhe über dem Horizont und Richtung gewählt nach dem Bild (BLICK_SCHWEIZ_*)
        const abstand = BLICK_SCHWEIZ_BREITE_KM / 2 / Math.tan(halbeSicht)
        const h = BLICK_SCHWEIZ_HOEHE * Math.PI / 180, r = BLICK_SCHWEIZ_WEST * Math.PI / 180
        const zx = X(BLICK_SCHWEIZ_ZIEL[0]), zz = Z(BLICK_SCHWEIZ_ZIEL[1])
        kamera.position.set(zx - Math.sin(r) * Math.cos(h) * abstand, Y(mittel) + Math.sin(h) * abstand, zz + Math.cos(r) * Math.cos(h) * abstand)
        steuerung.target.set(zx, Y(mittel), zz)
      } else {
        // in einem Ausschnitt näher und flacher, von Süden leicht von Westen, Norden oben (Michael, 2026-11-02, Bildschirmfoto «80 km um
        // Bern»: «Standardmässig soll diese Perspektive auf einen Ausschnitt sein»): an der Mitte etwa die Breite des Ausschnitts im Bild,
        // 26° über dem Horizont, 20° westlich von Süden (BLICK_*, gewählt nach dem Bild)
        const abstand = (weite / 1000) * BLICK_AUSSCHNITT_BREITE / 2 / Math.tan(halbeSicht)
        const h = BLICK_AUSSCHNITT_HOEHE * Math.PI / 180, r = BLICK_AUSSCHNITT_WEST * Math.PI / 180
        kamera.position.set(-Math.sin(r) * Math.cos(h) * abstand, Y(mittel) + Math.sin(h) * abstand, Math.cos(r) * Math.cos(h) * abstand)
        steuerung.target.set(0, Y(mittel), 0)
      }
      // in den Feldern von 4 km und 1 km näher heran (vorher überall 2 % der Breite, im Feld von 1 km 20 m)
      steuerung.minDistance = weite / 1000 * (stufe === 'ort' || stufe === 'nah' ? 0.004 : 0.02)
      steuerung.maxDistance = weite / 1000 * 2
      steuerung.update()
    }

    // die Sonne: ihr Ziel in der Mitte des Modells, der Schattenausschnitt über das ganze Modell
    wurzel.userData.sonnenMitte = Y(mittel)
    {
      const cam = k.sonne.shadow.camera, halb = weiteKm * 0.8
      cam.left = -halb; cam.right = halb; cam.top = halb; cam.bottom = -halb
      cam.near = 0.001; cam.far = weiteKm * 8
      cam.updateProjectionMatrix()
      k.sonne.target.position.set(0, Y(mittel), 0)
    }
    // je Stück ein Netz mit seinem Luftbild
    const boeden = new THREE.Group()
    boeden.name = 'boeden'
    wurzel.add(boeden)
    const netze = teile.map(({ di, dj, g }) => {
      const { ost, nord, m, breite, hoehe } = g.raster
      const geo = new THREE.BufferGeometry()
      const pos = new Float32Array(breite * hoehe * 3), uv = new Float32Array(breite * hoehe * 2)
      for (let j = 0; j < hoehe; j++) for (let i = 0; i < breite; i++) { uv[(j * breite + i) * 2] = (i + 0.5) / breite; uv[(j * breite + i) * 2 + 1] = 1 - (j + 0.5) / hoehe }
      const idx = new Uint32Array((breite - 1) * (hoehe - 1) * 6)
      let w = 0
      for (let j = 0; j < hoehe - 1; j++) for (let i = 0; i < breite - 1; i++) {
        const a = j * breite + i
        idx[w++] = a; idx[w++] = a + breite; idx[w++] = a + 1; idx[w++] = a + 1; idx[w++] = a + breite; idx[w++] = a + breite + 1
      }
      geo.setIndex(new THREE.BufferAttribute(idx, 1))
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
      const textur = new THREE.CanvasTexture(g.bild)
      textur.colorSpace = THREE.SRGBColorSpace
      textur.anisotropy = renderer.capabilities.getMaxAnisotropy()
      const netz = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: textur }))
      netz.castShadow = netz.receiveShadow = true
      boeden.add(netz)
      const setzen = () => {
        for (let j = 0; j < hoehe; j++) {
          for (let i = 0; i < breite; i++) {
            // ein Seegrund unter dem Boden des Sockels wird dort abgeschnitten
            const q = j * breite + i, z = g.h[q] === KEINE_HOEHE ? tief : Math.max(g.h[q], boden)
            pos[q * 3] = X(ost + (i + 0.5) * m); pos[q * 3 + 1] = Y(z); pos[q * 3 + 2] = Z(nord - (j + 0.5) * m)
          }
        }
        geo.attributes.position.needsUpdate = true
        geo.computeVertexNormals()
        geo.computeBoundingSphere()
      }
      setzen()
      return { di, dj, g, pos, setzen, netz }
    })
    // über den Seen keine eigene Wasserfläche: das Gelände mit dem Luftbild ist die Oberfläche wie vor dem Seegrund (Michael, 2026-10-25:
    // die Seeoberflächen «flimmern», «das Bild der Landkarten, das ich haben möchte»); der See zeigt sich im Schnitt der Wände

    // der Sockel, neu bei jeder Höhe; nur an den äusseren Kanten der Stücke
    const sockel = new THREE.Group()
    wurzel.add(sockel)
    // matt, damit die Seiten im Licht verschieden hell sind
    const wandMaterialien = SOCKEL_WAND_FARBEN.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, side: THREE.DoubleSide }))
    const platteMaterial = new THREE.MeshStandardMaterial({ color: SOCKEL_PLATTE_FARBE, roughness: 0.5, metalness: 0 })
    // die oberen Kanten der Wände, je mit der Richtung nach aussen (für die Linien der Höhen)
    let kantenOben: Array<{ p: Float32Array; nx: number; nz: number }> = []
    const wandWasserMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.92 })
    const schnittOben = new THREE.Color(WASSER_SCHNITT_OBEN), schnittMitte = new THREE.Color(WASSER_SCHNITT_MITTE), schnittUnten = new THREE.Color(WASSER_SCHNITT_UNTEN)
    const schnittFarbe = new THREE.Color()
    const lockerMaterial = new THREE.MeshLambertMaterial({ color: LOCKER_FARBE, side: THREE.DoubleSide })
    // Stufe Schweiz: die Ringe der Landesgrenze in Modellkoordinaten und die Maske (weiss im Land), sobald geladen
    let land: Array<Float32Array> | null = null
    let maske: { d: Uint8ClampedArray; w: number; h: number; x0: number; z0: number; sx: number; sz: number } | null = null
    const imLand = (x: number, z: number) => {
      if (!maske) return true
      const i = Math.floor((x - maske.x0) * maske.sx), j = Math.floor((z - maske.z0) * maske.sz)
      return i >= 0 && j >= 0 && i < maske.w && j < maske.h && maske.d[(j * maske.w + i) * 4] > 127
    }
    wurzel.userData.ausserLand = (x: number, z: number) => !imLand(x, z)
    const landWandMaterial = new THREE.MeshStandardMaterial({ color: LAND_WAND_FARBE, roughness: 0.6, metalness: 0, side: THREE.DoubleSide })
    // Deckel und Ausland ohne Licht im Grau der Kuppel, so sind ihre Ränder nicht zu sehen (2026-11-14; vorher der Deckel beleuchtet in #262626)
    const auslandMaterial = new THREE.MeshBasicMaterial({ color: AUSLAND_HORIZONT })
    const deckelMaterial = auslandMaterial
    // die oberen Kanten der Wand entlang der Grenze, je Stück mit der Richtung nach aussen (nur für die Linien der Höhen, ohne Zahlen)
    let landKanten: number[][] = []
    const sockelBauen = () => {
      for (const o of sockel.children) (o as THREE.Mesh).geometry.dispose()
      sockel.clear()
      kantenOben = []
      landKanten = []
      const unten = Y(tief) - wand - zeitBand
      for (const { di, dj, g, pos } of netze) {
        const { breite, hoehe } = g.raster
        // Norden, Osten, Süden, Westen; nur, wo kein Stück daneben liegt
        const kanten: Array<[number[], number, number] | null> = [
          dj === b.dj[1] ? [Array.from({ length: breite }, (_, i) => i), 0, -1] : null,
          di === b.di[1] ? [Array.from({ length: hoehe }, (_, j) => j * breite + breite - 1), 1, 0] : null,
          dj === b.dj[0] ? [Array.from({ length: breite }, (_, i) => (hoehe - 1) * breite + breite - 1 - i), 0, 1] : null,
          di === b.di[0] ? [Array.from({ length: hoehe }, (_, j) => (hoehe - 1 - j) * breite), -1, 0] : null,
        ]
        kanten.forEach((kk, seite) => {
          if (!kk) return
          const [kante, nx, nz] = kk
          const p = new Float32Array(kante.length * 6), oben = new Float32Array(kante.length * 3)
          kante.forEach((q, i) => {
            // mit dem Land endet die Wand des Sockels am tiefsten Punkt, darüber steht das Land
            const x = pos[q * 3], y = land ? Y(tief) : pos[q * 3 + 1], z = pos[q * 3 + 2]
            p.set([x, y, z, x, unten, z], i * 6)
            oben.set([x, y, z], i * 3)
          })
          kantenOben.push({ p: oben, nx, nz })
          const ix: number[] = []
          for (let i = 0; i < kante.length - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
          const gw = new THREE.BufferGeometry()
          gw.setAttribute('position', new THREE.BufferAttribute(p, 3))
          gw.setIndex(ix)
          gw.computeVertexNormals()
          sockel.add(new THREE.Mesh(gw, wandMaterialien[seite]))
          // im Schnitt der Wand das Lockergestein: von der Oberfläche (oder dem Seegrund) bis auf den Fels laut swissBEDROCK
          const fe = land ? undefined : g.fels
          if (fe) {
            const vor = weiteKm * 0.0005, lp: number[] = [], li: number[] = []
            // über einem See beginnt das Lockergestein am Grund
            const oberkante = (q: number) => { const sg = g.seegrund?.[q]; return sg !== undefined && !Number.isNaN(sg) ? Math.max(unten, Y(sg)) : pos[q * 3 + 1] }
            const hat = (q: number) => !Number.isNaN(fe[q]) && Y(fe[q]) < oberkante(q)
            kante.forEach((q, i) => {
              const x = pos[q * 3] + nx * vor, y = oberkante(q), z = pos[q * 3 + 2] + nz * vor
              lp.push(x, y, z, x, Number.isNaN(fe[q]) ? y : Math.max(unten, Math.min(y, Y(fe[q]))), z)
              if (i && (hat(q) || hat(kante[i - 1])) && !Number.isNaN(fe[q]) && !Number.isNaN(fe[kante[i - 1]])) li.push((i - 1) * 2, i * 2, (i - 1) * 2 + 1, i * 2, i * 2 + 1, (i - 1) * 2 + 1)
            })
            if (li.length) {
              const gl = new THREE.BufferGeometry()
              gl.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3))
              gl.setIndex(li)
              gl.computeVertexNormals()
              sockel.add(new THREE.Mesh(gl, lockerMaterial))
            }
          }
          // im Schnitt der Wand das Wasser eines Sees zwischen Grund und Spiegel, knapp vor der Wand
          const w = land ? undefined : g.wasser
          if (w) {
            // je Säule mehrere Punkte vom Spiegel zum Grund, damit es schon in den oberen Metern dunkel wird, nicht erst unten
            const vor = weiteKm * 0.0008, bp: number[] = [], bi: number[] = [], bf: number[] = []
            const n = WASSER_SCHNITT_STUFEN.length
            kante.forEach((q, i) => {
              const x = pos[q * 3] + nx * vor, z = pos[q * 3 + 2] + nz * vor
              // von der Oberfläche bis zum Grund, am Boden des Sockels abgeschnitten
              const sg = g.seegrund?.[q], oben = pos[q * 3 + 1] * 1000
              const spiegel = oben
              const tiefe = sg === undefined || Number.isNaN(sg) ? 0 : Math.max(0, spiegel - Math.max(unten * 1000, sg))
              for (const f of WASSER_SCHNITT_STUFEN) {
                const d = f * tiefe
                bp.push(x, Y(spiegel - d), z)
                const t = Math.min(1, d / WASSER_DUNKEL_M)
                schnittFarbe.copy(schnittOben).lerp(schnittMitte, Math.min(1, t * 4)).lerp(schnittUnten, Math.max(0, (t - 0.25) / 0.75))
                bf.push(schnittFarbe.r, schnittFarbe.g, schnittFarbe.b)
              }
              if (i && !Number.isNaN(w[q]) && !Number.isNaN(w[kante[i - 1]])) {
                for (let r = 0; r < n - 1; r++) {
                  const a0 = (i - 1) * n + r, a1 = a0 + 1, b0 = i * n + r, b1 = b0 + 1
                  // beide Seiten mit der Normalen nach oben (DoubleSide drehte sie von hinten nach unten, der Schnitt wurde schwarz)
                  bi.push(a0, a1, b0, b0, a1, b1, a0, b0, a1, b0, b1, a1)
                }
              }
            })
            if (bi.length) {
              const gb = new THREE.BufferGeometry()
              gb.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3))
              gb.setAttribute('color', new THREE.Float32BufferAttribute(bf, 3))
              // beleuchtet wie die Wasserfläche, so bleibt der Schnitt bei jedem Sonnenstand dunkler als sie
              gb.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(bp.length).map((_, k) => (k % 3 === 1 ? 1 : 0)), 3))
              gb.setIndex(bi)
              sockel.add(new THREE.Mesh(gb, wandWasserMaterial))
            }
          }
        })
      }
      // die Platte darunter, etwas breiter
      const bx = X(E1) - X(E0) + 2 * ueber, bz = Z(N0) - Z(N1) + 2 * ueber
      const gp = new THREE.BoxGeometry(bx, platte, bz)
      const pl = new THREE.Mesh(gp, platteMaterial)
      // die Platte nur in der Brille, auf dem Bildschirm endet der Sockel mit der Wand (Michael, 2026-11-14: «Sockel unten vereinfachen. Es soll nicht so
      // aussehen als wäre unten noch eine weitere Platte»; je Bild)
      pl.name = 'platte'
      pl.position.set(0, unten - platte / 2, 0)
      sockel.add(pl)
      if (land) {
        // der Deckel des Sockels knapp unter dem tiefsten Punkt, darauf das Land mit seiner Wand bis hinunter
        const yd = Y(tief) - weiteKm * LAND_DECKEL_TIEFER
        // mit dem Land als Loch, sonst kämpfen Deckel und flaches Gelände in der Tiefe des Bilds; die Enklaven (Büsingen, Campione) gehören
        // zum Deckel; die Form liegt in x und −z, rotateX legt sie flach
        const pfad = (r: Float32Array) => { const v: THREE.Vector2[] = []; for (let i = 0; i + 1 < r.length; i += 2) v.push(new THREE.Vector2(r[i], -r[i + 1])); return v }
        const gross = land.reduce((a, r) => (r.length > a.length ? r : a))
        const rahmen = new THREE.Shape([new THREE.Vector2(X(E0), -Z(N0)), new THREE.Vector2(X(E1), -Z(N0)), new THREE.Vector2(X(E1), -Z(N1)), new THREE.Vector2(X(E0), -Z(N1))])
        rahmen.holes.push(new THREE.Path(pfad(gross)))
        const gd = new THREE.ShapeGeometry([rahmen, ...land.filter((r) => r !== gross).map((r) => new THREE.Shape(pfad(r)))])
        gd.rotateX(-Math.PI / 2)
        const de = new THREE.Mesh(gd, deckelMaterial)
        de.position.y = yd
        de.receiveShadow = true
        sockel.add(de)
        // das Ausland läuft dunkelgrau weiter, knapp unter dem Deckel, gegen aussen durchsichtig in die Kuppel (Michael, 2026-11-14:
        // «Ausland dunkelgrau weiterziehen»); nur auf dem Bildschirm (je Bild)
        // mit dem Rechteck des Deckels als Loch: unter dem Land flimmerte die Fläche sonst aus der Ferne durch das Gelände (Michael, 2026-11-14:
        // «Auf der Schweiz flimmert es noch mit dem schwarzen Untergrund»; die Tiefe reicht auf 400 km nicht für einige hundert Meter)
        const kreis = new THREE.Shape().absarc(0, 0, AUSLAND_BIS * weiteKm, 0, Math.PI * 2, false)
        kreis.holes.push(new THREE.Path([new THREE.Vector2(X(E0), -Z(N0)), new THREE.Vector2(X(E1), -Z(N0)), new THREE.Vector2(X(E1), -Z(N1)), new THREE.Vector2(X(E0), -Z(N1))]))
        const ga = new THREE.ShapeGeometry(kreis, 96)
        ga.rotateX(-Math.PI / 2)
        const au = new THREE.Mesh(ga, auslandMaterial)
        au.name = 'ausland'
        au.position.y = yd
        sockel.add(au)
        const raus = weiteKm * 0.0015
        for (const ring of land) {
          const n = ring.length / 2, p = new Float32Array(n * 6), ix: number[] = [], oben: number[] = []
          for (let i = 0; i < n; i++) {
            const x = ring[i * 2], z = ring[i * 2 + 1]
            const h = bestandHoehe(b, cE + x * 1000, cN - z * 1000)
            const y = Number.isFinite(h) && h !== KEINE_HOEHE ? Y(Math.max(h, boden)) : Y(tief)
            p.set([x, y, z, x, yd, z], i * 6)
            oben.push(x, y, z)
            if (i) ix.push((i - 1) * 2, (i - 1) * 2 + 1, i * 2, i * 2, (i - 1) * 2 + 1, i * 2 + 1)
          }
          const gw = new THREE.BufferGeometry()
          gw.setAttribute('position', new THREE.BufferAttribute(p, 3))
          gw.setIndex(ix)
          gw.computeVertexNormals()
          const m = new THREE.Mesh(gw, landWandMaterial)
          m.castShadow = m.receiveShadow = true
          sockel.add(m)
          // je Stück der Kante die Richtung nach aussen, geprüft an der Maske (Löcher wie Büsingen zeigen nach innen)
          const k: number[] = []
          for (let i = 0; i + 1 < n; i++) {
            const ax = oben[i * 3], az = oben[i * 3 + 2], bx = oben[i * 3 + 3], bz = oben[i * 3 + 5]
            const l = Math.hypot(bx - ax, bz - az) || 1
            let nx = (bz - az) / l, nz = -(bx - ax) / l
            if (imLand((ax + bx) / 2 + nx * raus * 3, (az + bz) / 2 + nz * raus * 3)) { nx = -nx; nz = -nz }
            k.push(ax + nx * raus, oben[i * 3 + 1], az + nz * raus, bx + nx * raus, oben[i * 3 + 4], bz + nz * raus)
          }
          landKanten.push(k)
        }
      }
    }
    sockelBauen()

    // die Höhenlinien in den Wänden und auf dem Gelände (die durchsichtigen Scheiben dazwischen gibt es nicht mehr, Michael,
    // 2026-10-24: «Die Schichten weglassen (Höhen). Die Linien allerdings belassen»), nur auf Höhen zwischen dem tiefsten und dem höchsten Punkt
    const hoehen = new THREE.Group()
    hoehen.name = 'hoehen'
    hoehen.visible = false
    wurzel.add(hoehen)
    const ebeneH = [k.verlauf.hoehen.ebene]
    const linienMaterial = HOEHEN_STUFEN.map(([, color]) => new LineMaterial({ color, linewidth: HOEHEN_LINIE_PX, clippingPlanes: ebeneH }))
    const kurvenMaterial = HOEHEN_STUFEN.map(([, color]) => new LineMaterial({ color, linewidth: HOEHEN_LINIE_PX, transparent: true,
      opacity: 0.6, depthWrite: false, clippingPlanes: ebeneH }))
    // eine neue Stufe blendet ein, was eingeschaltet ist, wieder von vorne
    k.verlauf.hoehen.p = 0; k.verlauf.orte.p = 0; k.verlauf.gipfel.p = 0
    const linienSetzen = (g: THREE.BufferAttribute | number[], m: LineMaterial) => {
      const geo = new LineSegmentsGeometry()
      geo.setPositions(g as number[])
      const l = new LineSegments2(geo, m)
      l.renderOrder = 3
      hoehen.add(l)
    }
    // die Zahl jeder Höhe klein über ihrer Linie in den Wänden (Michael, 2026-10-24: «Bei den Linien soll klein 1000, 2000,
    // 3000 und 4000 stehen»), je Wand einmal, in der Farbe der Linie
    const zahlBild = (z: number, farbe: string) => {
      const c = document.createElement('canvas'), x = c.getContext('2d')!
      const px = 22, text = `${z.toLocaleString(zahlOrt())} m`
      x.font = `bold ${px}px Helvetica, system-ui, sans-serif`
      c.width = Math.ceil(x.measureText(text).width) + 8; c.height = px + 6
      x.font = `bold ${px}px Helvetica, system-ui, sans-serif`
      x.lineWidth = 5; x.lineJoin = 'round'; x.strokeStyle = 'rgba(0,0,0,0.9)'; x.strokeText(text, 4, px)
      x.fillStyle = farbe; x.fillText(text, 4, px)
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
      return { t, b: c.width, h: c.height }
    }
    const zahlSetzen = (z: number, farbe: string, x: number, y: number, zz: number, nx: number, nz: number) => {
      const { t, b: bw, h } = zahlBild(z, farbe)
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, clippingPlanes: ebeneH, depthWrite: false }))
      sp.userData = { b: bw * HOEHEN_ZAHL_GROESSE, h: h * HOEHEN_ZAHL_GROESSE, verhaeltnis: bw / h, brilleM: HOEHEN_ZAHL_BRILLE_M,
        nach: new THREE.Vector3(nx, 0, nz) }
      sp.scale.set(sp.userData.b, sp.userData.h, 1)
      sp.center.set(0, 0)
      sp.position.set(x, y, zz)
      sp.renderOrder = 4
      hoehen.add(sp)
    }
    const hoehenBauen = () => {
      for (const o of hoehen.children) {
        if (o instanceof THREE.Sprite) { o.material.map?.dispose(); o.material.dispose() } else (o as THREE.Mesh).geometry.dispose()
      }
      hoehen.clear()
      const raus = weiteKm * 0.0015, heben = weiteKm * 0.0006
      HOEHEN_STUFEN.forEach(([z], s) => {
        if (!(z > tief && z < hoechst)) return
        const y = Y(z)
        // die Linie in den Wänden: wo die Wand über die Höhe reicht, ein schmales Band knapp vor der Wand
        const band: number[] = []
        for (const { p, nx, nz } of kantenOben) {
          // die Zahl zweimal je Wand, je gut ein Fünftel vom Ende (in der Mitte sitzen + und −; ein Ende liegt oft ausserhalb des
          // Bilds), beim nächsten Stück von dort zur Mitte, an dem die Wand über die Linie reicht
          const stuecke = p.length / 3 - 1
          const ueber = (i: number) => p[i * 3 + 1] > y + weiteKm * 0.004 && p[i * 3 + 4] > y + weiteKm * 0.004
          for (const [von, bis, schritt] of [[Math.floor(stuecke * 0.2), Math.floor(stuecke * 0.42), 1], [Math.ceil(stuecke * 0.8), Math.ceil(stuecke * 0.58), -1]]) {
            for (let i = von; schritt > 0 ? i < bis : i > bis; i += schritt) {
              if (!ueber(i)) continue
              zahlSetzen(z, HOEHEN_STUFEN[s][1], p[i * 3] + nx * raus * 2, y + heben, p[i * 3 + 2] + nz * raus * 2, nx, nz)
              break
            }
          }
          for (let i = 0; i < p.length / 3 - 1; i++) {
            let ax = p[i * 3], ay = p[i * 3 + 1], az = p[i * 3 + 2], bx = p[i * 3 + 3], by = p[i * 3 + 4], bz = p[i * 3 + 5]
            if (ay < y && by < y) continue
            if (ay < y) { const t = (y - ay) / (by - ay); ax += (bx - ax) * t; az += (bz - az) * t }
            else if (by < y) { const t = (y - ay) / (by - ay); bx = ax + (bx - ax) * t; bz = az + (bz - az) * t }
            const ox = nx * raus, oz = nz * raus
            band.push(ax + ox, y, az + oz, bx + ox, y, bz + oz)
          }
        }
        // die Wand entlang der Landesgrenze
        for (const k of landKanten) {
          for (let i = 0; i < k.length; i += 6) {
            let ax = k[i], ay = k[i + 1], az = k[i + 2], bx = k[i + 3], by = k[i + 4], bz = k[i + 5]
            if (ay < y && by < y) continue
            if (ay < y) { const t = (y - ay) / (by - ay); ax += (bx - ax) * t; az += (bz - az) * t }
            else if (by < y) { const t = (y - ay) / (by - ay); bx = ax + (bx - ax) * t; bz = az + (bz - az) * t }
            band.push(ax, y, az, bx, y, bz)
          }
        }
        if (band.length) linienSetzen(band, linienMaterial[s])
        // dieselbe Höhe als Linie auf dem Gelände, etwas durchsichtig (Michael, 2026-10-21: «Linie mit etwas Transparenz den
        // Bergen entlang weiterführen. So sieht man die Grenzen besser»): je Stück die Höhenlinie im Raster (Marching Squares),
        // knapp über dem Gelände
        const kurve: number[] = []
        for (const { g, pos } of netze) {
          const { breite, hoehe } = g.raster
          const hz = (q: number) => (g.h[q] === KEINE_HOEHE ? tief : g.h[q]) - z
          const schnitt = (a: number, b: number): [number, number] => {
            const t = hz(a) / (hz(a) - hz(b))
            return [pos[a * 3] + t * (pos[b * 3] - pos[a * 3]), pos[a * 3 + 2] + t * (pos[b * 3 + 2] - pos[a * 3 + 2])]
          }
          for (let j = 0; j < hoehe - 1; j++) {
            for (let i = 0; i < breite - 1; i++) {
              const a = j * breite + i, b = a + 1, c = a + breite + 1, d = a + breite
              const p: Array<[number, number]> = []
              for (const [u, v] of [[a, b], [b, c], [c, d], [d, a]]) if ((hz(u) >= 0) !== (hz(v) >= 0)) p.push(schnitt(u, v))
              for (let k = 0; k + 1 < p.length; k += 2) {
                if (!imLand((p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2)) continue
                kurve.push(p[k][0], y + heben, p[k][1], p[k + 1][0], y + heben, p[k + 1][1])
              }
            }
          }
        }
        if (kurve.length) linienSetzen(kurve, kurvenMaterial[s])
      })
    }
    hoehenBauen()

    // Stufe Schweiz: nur das Land (LAND_*); die Landesgrenze laden, die Maske zeichnen, das Gelände daneben ausblenden, Wand und Deckel bauen
    let landWeg = false
    if (stufe === 'schweiz' && netze.length === 1) {
      void kartengrundLaden().then((kg) => {
        if (landWeg) return
        const { g } = netze[0], { ost, nord, m, breite, hoehe } = g.raster
        const ringe = kg.land.map((r: { start: [number, number]; d: number[] }) => {
          let la = r.start[0], lo = r.start[1]
          const pkt: Array<[number, number]> = [lv95(la / 1e5, lo / 1e5)]
          for (let i = 0; i + 1 < r.d.length; i += 2) { la += r.d[i]; lo += r.d[i + 1]; pkt.push(lv95(la / 1e5, lo / 1e5)) }
          if (pkt.length > 2 && (pkt[0][0] !== pkt[pkt.length - 1][0] || pkt[0][1] !== pkt[pkt.length - 1][1])) pkt.push(pkt[0])
          return pkt
        })
        // die Maske über das Bild des Stücks, wie seine uv
        const bw = breite * m, bh = hoehe * m
        const w = LAND_MASKE_PX, h = Math.max(1, Math.round(LAND_MASKE_PX * bh / bw))
        const c = document.createElement('canvas'); c.width = w; c.height = h
        const x = c.getContext('2d', { willReadFrequently: true })!
        x.fillStyle = '#000'; x.fillRect(0, 0, w, h)
        x.beginPath()
        for (const r of ringe) r.forEach(([e, n], i) => { const px = (e - ost) / bw * w, py = (nord - n) / bh * h; if (i) x.lineTo(px, py); else x.moveTo(px, py) })
        x.fillStyle = '#fff'; x.fill('evenodd')
        maske = { d: x.getImageData(0, 0, w, h).data, w, h, x0: X(ost), z0: Z(nord), sx: w / (bw / 1000), sz: h / (bh / 1000) }
        const t = new THREE.CanvasTexture(c)
        const mat = netze[0].netz.material as THREE.MeshLambertMaterial
        mat.alphaMap = t; mat.alphaTest = 0.5; mat.needsUpdate = true
        // die Ringe alle LAND_SCHRITT_M unterteilt, damit die Wand dem Gelände folgt
        land = ringe.map((r) => {
          const a: number[] = []
          for (let i = 0; i + 1 < r.length; i++) {
            const [e0, n0] = r[i], [e1, n1] = r[i + 1], st = Math.max(1, Math.ceil(Math.hypot(e1 - e0, n1 - n0) / LAND_SCHRITT_M))
            for (let s2 = 0; s2 < st; s2++) a.push(X(e0 + (e1 - e0) * s2 / st), Z(n0 + (n1 - n0) * s2 / st))
          }
          a.push(X(r[r.length - 1][0]), Z(r[r.length - 1][1]))
          return new Float32Array(a)
        })
        sockelBauen()
        hoehenBauen()
      }).catch(() => {})
    }

    // Namen: Gipfel und Orte, auf dem Bildschirm in fester Grösse, in der Brille in Metern
    const schilder = new THREE.Group()
    schilder.name = 'schilder'
    wurzel.add(schilder)
    const gipfelMastKm = weiteKm * ORT_MAST
    const gipfelGruppe = new THREE.Group()
    gipfelGruppe.name = 'gipfel'
    wurzel.add(gipfelGruppe)
    const gipfelMast = new LineMaterial({ color: ORT_GRAU, linewidth: ORT_MAST_PX, clippingPlanes: [k.verlauf.gipfel.ebene] })
    // Gipfel mit demselben eckigen Schild wie die Orte, nur umgekehrt: weiss mit dunkelgrauer Schrift (Michael, 2026-10-25: «Gipfel
    // sollen gleiche Schilder haben wie Orte nur invertiert»)
    const schild = (text: string, e: number, n: number, z: number) => {
      const c = document.createElement('canvas'), x = c.getContext('2d')!
      const px = 26, schrift = `normal ${px}px Helvetica, system-ui, sans-serif`
      x.font = schrift
      c.width = Math.ceil(x.measureText(text).width) + 18; c.height = px + 14
      x.font = schrift
      x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(0, 0, c.width, c.height, SCHILD_RUND_PX); x.fill()
      x.fillStyle = ORT_GRAU; x.fillText(text, 9, px + 1)
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false }))
      sp.visible = false
      sp.userData = { art: 'gipfel', e, n, z, b: c.width * 0.00085, h: c.height * 0.00085, verhaeltnis: c.width / c.height }
      sp.scale.set(sp.userData.b, sp.userData.h, 1)
      sp.center.set(0.5, 0)
      sp.position.set(X(e), Y(z), Z(n))
      // auf einem Mast wie die Orte (Michael, 2026-10-25: «Auch Mast»)
      sp.position.y += gipfelMastKm
      sp.renderOrder = 3
      schilder.add(sp)
      const geo = new LineSegmentsGeometry()
      geo.setPositions([X(e), Y(z), Z(n), X(e), Y(z) + gipfelMastKm, Z(n)])
      gipfelGruppe.add(mastMitRand(geo, gipfelMast))
    }
    const drin = (e: number, n: number) => [...b.teile.values()].some((t) => imRaster(t.raster, e, n))
    if (zusatz) {
      const gipfel = zusatz.sw.gipfel.filter((x) => x.hoehe_m !== null).map((x) => ({ x, l: lv95(x.lage[0], x.lage[1]) }))
        .filter(({ l }) => drin(l[0], l[1])).sort((a, c) => c.x.hoehe_m! - a.x.hoehe_m!)
      const anzahl = (stufe === 'schweiz' ? 8 : stufe === 'gross' || stufe === 'mittel' ? 15 : stufe === 'region' ? 25 : stufe === 'ort' ? 10 : 4) * Math.min(3, b.teile.size)
      for (const { x, l } of gipfel.slice(0, anzahl)) schild(`▲ ${x.name} ${x.hoehe_m!.toLocaleString(zahlOrt())}`, l[0], l[1], x.hoehe_m!)
    }
    // Ortschaften wie die Bahnhöfe der Modellbahn (Michael, 2026-10-21: «mit deiner … dunkelgrauen Linie, die sehr dünn ist, und
    // deiner Fahne oben, wo weiss auf schwarzem Kasten der Ortsname steht»): ein Mast, oben ein eckiges dunkelgraues Schild;
    // welche, nach dem Rang der Objektart in swissTLMRegio, die grösseren zuerst
    const ortSchilder: Array<{ sp: THREE.Sprite; rang: number; mast: LineSegments2 | null }> = []
    const ortPunkt = new THREE.Vector3(), ortVorne = new THREE.Vector3(), bildGroesse = new THREE.Vector2()
    const ortGruppe = new THREE.Group()
    ortGruppe.name = 'orte'
    wurzel.add(ortGruppe)
    const mastKm = weiteKm * ORT_MAST
    // in der ganzen Schweiz nur Orte in der Schweiz; überall nur so viele, dass zwei Masten mindestens ORT_ABSTAND der Breite
    // auseinander stehen, die grösseren zuerst (die Liste ist nach dem Rang geordnet); welche davon zu sehen sind, wählt ortAuswahl
    const ortListe: Array<{ name: string; e: number; n: number; z: number; rang: number }> = []
    const abstand = weite * ORT_ABSTAND, hoechstensOrte = ORT_ANZAHL[stufe] * Math.min(3, b.teile.size)
    for (const [name, e, n, rang] of zusatz?.ortschaften ?? []) {
      if (ortListe.length >= hoechstensOrte) break
      if (rang < ORT_AB_RANG[stufe] || !drin(e, n)) continue
      // derselbe Name steht in der Quelle oft zweimal (Ortschaft und Weiler)
      if (ortListe.some((o) => o.name === name || Math.hypot(o.e - e, o.n - n) < abstand)) continue
      if (stufe === 'schweiz' && zusatz && !imGebiet(zusatz.pool, 'CH', ...wgs(e, n))) continue
      ortListe.push({ name, e, n, z: bestandHoehe(b, e, n), rang })
    }
    for (const o of ortListe) {
      const c = document.createElement('canvas'), x = c.getContext('2d')!
      const px = 26, schrift = `normal ${px}px Helvetica, system-ui, sans-serif`
      x.font = schrift
      c.width = Math.ceil(x.measureText(o.name).width) + 18; c.height = px + 14
      x.font = schrift
      x.fillStyle = ORT_GRAU; x.beginPath(); x.roundRect(0, 0, c.width, c.height, SCHILD_RUND_PX); x.fill()
      x.fillStyle = '#ffffff'; x.fillText(o.name, 9, px + 1)
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false }))
      sp.visible = false
      sp.userData = { art: 'orte', e: o.e, n: o.n, z: o.z, ueber: mastKm, b: c.width * 0.00085, h: c.height * 0.00085, verhaeltnis: c.width / c.height }
      sp.scale.set(sp.userData.b, sp.userData.h, 1)
      // die Tafel sitzt mittig auf dem Mast (Michael, 2026-10-21: «eingemittet zur Tafel»)
      sp.center.set(0.5, 0)
      sp.position.set(X(o.e), Y(o.z) + mastKm, Z(o.n))
      sp.renderOrder = 3
      sp.userData.gezeigt = false
      schilder.add(sp)
      ortSchilder.push({ sp, rang: o.rang, mast: null })
    }
    const mastMaterial = new LineMaterial({ color: ORT_GRAU, linewidth: ORT_MAST_PX, clippingPlanes: [k.verlauf.orte.ebene] })
    const mastenBauen = () => {
      for (const o of ortGruppe.children) (o as LineSegments2).geometry.dispose()
      ortGruppe.clear()
      // je Ort ein eigener Mast, damit er mit seinem Schild kommt und geht
      ortListe.forEach((o, i) => {
        const geo = new LineSegmentsGeometry()
        geo.setPositions([X(o.e), Y(o.z), Z(o.n), X(o.e), Y(o.z) + mastKm, Z(o.n)])
        const mast = mastMitRand(geo, mastMaterial)
        mast.visible = !!ortSchilder[i].sp.userData.gezeigt
        ortSchilder[i].mast = mast
        ortGruppe.add(mast)
      })
    }
    mastenBauen()
    // welche Orte zu sehen sind: von denen im Bild die grössten (Rang der Objektart), bei gleichem Rang die näher an der Mitte des
    // Bilds, ohne dass sich ihre Schilder überdecken, höchstens ORT_MAX; sind es so weniger als ORT_MIN, kommen weitere dazu, auch
    // wenn sie sich überdecken. Neu gewählt, wenn die Kamera 0,25 s ruht, in der Brille alle 0,5 s
    const ortAuswahl = () => {
      const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : k.kamera
      k.renderer.getSize(bildGroesse)
      const H = bildGroesse.y, W = bildGroesse.x, f = H / (2 * Math.tan((k.kamera.fov * Math.PI) / 360))
      const imBild: Array<{ o: typeof ortSchilder[number]; x: number; y: number; w: number; h: number; mitte: number }> = []
      for (const o of ortSchilder) {
        o.sp.getWorldPosition(ortPunkt)
        // hinter der Kamera nicht (die Tiefe nach project liegt bei weiter Sicht knapp an 1 und taugt dafür nicht)
        if (ortVorne.copy(ortPunkt).applyMatrix4(cam.matrixWorldInverse).z >= 0) continue
        const p = ortPunkt.project(cam)
        if (Math.abs(p.x) > 0.95 || Math.abs(p.y) > 0.95) continue
        imBild.push({ o, x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, w: o.sp.userData.b * f, h: o.sp.userData.h * f, mitte: Math.hypot(p.x, p.y) })
      }
      imBild.sort((a, c) => c.o.rang - a.o.rang || a.mitte - c.mitte)
      const gewaehlt: typeof imBild = []
      const deckt = (a: typeof imBild[number], c: typeof imBild[number]) =>
        Math.abs(a.x - c.x) < (a.w + c.w) / 2 + 6 && a.y - a.h - 4 < c.y && c.y - c.h - 4 < a.y
      for (const q of imBild) {
        if (gewaehlt.length >= ORT_MAX) break
        if (!gewaehlt.some((g) => deckt(g, q))) gewaehlt.push(q)
      }
      for (const q of imBild) { if (gewaehlt.length >= ORT_MIN) break; if (!gewaehlt.includes(q)) gewaehlt.push(q) }
      const an = new Set(gewaehlt.map((g) => g.o))
      for (const o of ortSchilder) {
        o.sp.userData.gezeigt = an.has(o)
        if (o.mast) o.mast.visible = an.has(o)
      }
    }
    let ortZeit = 0, ortRuhe = 0
    const ortLage = new THREE.Vector3(Infinity, 0, 0), ortDreh = new THREE.Quaternion()
    const ortSchritt = () => {
      const nah = namenZuNah(b, wurzel, k.kamera, renderer.xr.isPresenting)
      schilder.visible = gipfelGruppe.visible = ortGruppe.visible = !nah
      if (!ortSchilder.length) return
      const jetzt = performance.now()
      if (renderer.xr.isPresenting) { if (jetzt - ortZeit > 500) { ortZeit = jetzt; ortAuswahl() } return }
      const kam = k.kamera
      // ruhig heisst: je Bild weniger als ein Hunderttausendstel der Weite verschoben und kaum gedreht; die gedämpfte Steuerung läuft nach einer Geste
      // noch lange um winzige Beträge nach, mit genauem Vergleich ruhte die Kamera nie und es erschien kein Ort (Michael, 2026-10-25:
      // «keine Orte angezeigt obwohl der Schalter ON ist»)
      if (kam.position.distanceTo(ortLage) > weiteKm * 1e-5 || kam.quaternion.angleTo(ortDreh) > 1e-5) { ortLage.copy(kam.position); ortDreh.copy(kam.quaternion); ortRuhe = jetzt; return }
      if (ortRuhe && jetzt - ortRuhe > 250) { ortRuhe = 0; ortAuswahl() }
    }
    k.jeBild.push(ortSchritt)

    // + und − in der Mitte jeder Seite unter der Platte des Sockels, hängend, damit sie keine Schalter an den Wänden verdecken
    // (Michael, 2026-10-24: «Sie sollen etwas weiter unten stehen und keine Tasten also Knöpfe verdecken»)
    const knopfGruppe = new THREE.Group()
    knopfGruppe.name = 'knoepfe'
    wurzel.add(knopfGruppe)
    // wo die Wände stehen, für die Schalter (eigener Effekt)
    wurzel.userData.waende = { x0: X(E0), x1: X(E1), z0: Z(N0), z1: Z(N1), y: Y(tief) - wand / 2, wand, zeit: wand * SOCKEL_ZEIT, W: weiteKm }
    const knoepfeSetzen = () => {
      for (const o of knopfGruppe.children) { const sp = o as THREE.Sprite; sp.material.map?.dispose(); sp.material.dispose() }
      knopfGruppe.clear()
      if (!knoepfe) return
      const y = Y(tief) - wand - zeitBand - platte, raus = ueber + weiteKm * 0.004, schritt = weiteKm * 0.13
      const mitten: Record<Seite, [number, number, number, number]> = {
        n: [(X(E0) + X(E1)) / 2, Z(N1) - raus, 1, 0], s: [(X(E0) + X(E1)) / 2, Z(N0) + raus, -1, 0],
        o: [X(E1) + raus, (Z(N0) + Z(N1)) / 2, 0, 1], w: [X(E0) - raus, (Z(N0) + Z(N1)) / 2, 0, -1],
      }
      for (const seite of ['n', 'o', 's', 'w'] as Seite[]) {
        const [x, z, ax, az] = mitten[seite]
        for (const plus of [true, false]) {
          const an = plus ? knoepfe.plus[seite] : knoepfe.minus[seite]
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: knopfBild(plus, an), depthTest: false, sizeAttenuation: false }))
          sp.userData = { b: KNOPF_BILD, h: KNOPF_BILD, verhaeltnis: 1, brilleM: KNOPF_BRILLE_M, aktion: () => cb.current.erweitern(seite, plus), seite, plus,
                          nach: new THREE.Vector3(az === 0 ? 0 : az > 0 ? 1 : -1, 0, ax === 0 ? 0 : ax > 0 ? -1 : 1) }
          sp.scale.set(KNOPF_BILD, KNOPF_BILD, 1)
          sp.center.set(0.5, 1.08)
          const d = (plus ? -1 : 1) * schritt / 2
          sp.position.set(x + ax * d, y, z + az * d)
          sp.renderOrder = 4
          knopfGruppe.add(sp)
        }
      }
    }
    knoepfeSetzen()
    // Sonne an oder aus: der Sockel wächst um das Band für die Zeit oder schrumpft wieder, + und − rücken mit
    wurzel.userData.sockelTiefer = (an: boolean) => {
      const neu = an ? wand * SOCKEL_ZEIT : 0
      if (neu === zeitBand) return
      zeitBand = neu
      sockelBauen()
      knoepfeSetzen()
    }

    // das gewählte Feld: ein gläserner Kasten in Karmin über dem Gelände
    const kasten = new THREE.Group()
    wurzel.add(kasten)
    // die Materialien bleiben über alle Stufen dieselben und sind schon übersetzt, bevor man wählt: sonst übersetzte die Grafik ihre Programme
    // beim ersten Wählen in jeder Stufe neu, und das Bild stand still (Michael, 2026-11-09, Brille: «beim Auswählen eines Ausschnittes stockt
    // es ziemlich stark»; im Browser hier gut 1 s beim ersten Wählen)
    const { kastenMaterial, kantenMaterial } = kastenStoffe()
    if (!kastenStoffe.uebersetzt) {
      kastenStoffe.uebersetzt = true
      // einmal winzig mitgezeichnet: erst das Zeichnen übersetzt sicher (compileAsync wartet nicht, wo die Grafik nicht nebenher übersetzen kann)
      const probe = new THREE.Group(), g = new THREE.BoxGeometry(1e-6, 1e-6, 1e-6), eg = new THREE.EdgesGeometry(g)
      probe.add(new THREE.Mesh(g, kastenMaterial), new THREE.LineSegments(eg, kantenMaterial))
      probe.traverse((o) => { o.frustumCulled = false })
      k.szene.add(probe)
      let bilder = 0
      const weg = () => {
        if (++bilder < 3) return
        k.szene.remove(probe); g.dispose(); eg.dispose()
        const i = k.jeBild.indexOf(weg); if (i >= 0) k.jeBild.splice(i, 1)
      }
      k.jeBild.push(weg)
    }
    let feldJetzt: Feld | null = null
    const setzeWahl = (fd: Feld | null) => {
      feldJetzt = fd
      for (const o of kasten.children) (o as THREE.Mesh).geometry.dispose()
      kasten.clear()
      if (!fd) return
      let hoch = 0
      for (let j = 0; j <= 10; j++) for (let i = 0; i <= 10; i++) hoch = Math.max(hoch, bestandHoehe(b, fd.e - fd.seite / 2 + (i * fd.seite) / 10, fd.n - fd.seite / 2 + (j * fd.seite) / 10))
      const bb = fd.seite / 1000, y0 = Y(tief - 50), y1 = Y(hoch) + bb * 0.15
      const box = new THREE.BoxGeometry(bb, y1 - y0, bb)
      const mesh = new THREE.Mesh(box, kastenMaterial)
      const kanten = new THREE.LineSegments(new THREE.EdgesGeometry(box), kantenMaterial)
      for (const o of [mesh, kanten]) { o.position.set(X(fd.e), (y0 + y1) / 2, Z(fd.n)); kasten.add(o) }
    }
    // Doppelklick am Desktop im Feld von 1 km (Michael, 2026-11-11: «möchte ich durch Doppelklick auf einen Bereich mit der Kamera dort näher
    // rankommen»): die Kamera fliegt in NAEHER_S zur Stelle, das Ziel dorthin, der Abstand auf NAEHER_FAKTOR, nie näher als minDistance; die
    // Richtung des Blicks bleibt
    // ein Doppelklick in den Himmel fliegt eine Stufe zurück, dorthin, wo die Kamera vor dem letzten Doppelklick ins Gelände war (Michael,
    // 2026-11-11: «Wenn man Doppelklickt soll man wieder eine Stufe zurückzoomen können, indem man in den Himmel klickt»); ohne frühere Stufe
    // nichts; ein neues Feld beginnt leer
    let letzterTipp = { t: 0, p: new THREE.Vector3() }, letzterDaneben = 0, flug: (() => void) | null = null
    const stapel: Array<{ ziel: THREE.Vector3; auge: THREE.Vector3 }> = []
    const fliegen = (zielT: THREE.Vector3, zielAuge: THREE.Vector3) => {
      if (flug) { const i = k.jeBild.indexOf(flug); if (i >= 0) k.jeBild.splice(i, 1) }
      const st = k.steuerung, kam = k.kamera, t0 = st.target.clone(), a0 = kam.position.clone(), start = performance.now()
      const schritt = () => {
        const a = Math.min(1, (performance.now() - start) / (NAEHER_S * 1000)), e = a * a * (3 - 2 * a)
        st.target.lerpVectors(t0, zielT, e)
        kam.position.lerpVectors(a0, zielAuge, e)
        st.update()
        if (a >= 1) { const i = k.jeBild.indexOf(schritt); if (i >= 0) k.jeBild.splice(i, 1); flug = null }
      }
      flug = schritt
      k.jeBild.push(schritt)
    }
    const naeherFliegen = (ziel: THREE.Vector3) => {
      const st = k.steuerung, kam = k.kamera, versatz = kam.position.clone().sub(st.target)
      const d0 = versatz.length(), d1 = Math.max(st.minDistance * 1.5, d0 * NAEHER_FAKTOR)
      stapel.push({ ziel: st.target.clone(), auge: kam.position.clone() })
      fliegen(ziel, ziel.clone().addScaledVector(versatz, d1 / d0))
    }
    k.wenn.daneben = () => {
      if (stufe !== 'nah' || !istDesktop() || k.inBrille()) return
      const jetzt = performance.now(), doppel = jetzt - letzterDaneben < NAEHER_DOPPEL_MS
      letzterDaneben = doppel ? 0 : jetzt
      const vorher = doppel ? stapel.pop() : undefined
      if (vorher) fliegen(vorher.ziel, vorher.auge)
    }
    // ein Tipp oder Abzug: ins gewählte Feld nochmals in der Brille taucht ein, sonst ein neues Feld
    k.wenn.tipp = (p) => {
      if (stufe === 'nah' && istDesktop() && !k.inBrille()) {
        const jetzt = performance.now(), doppel = jetzt - letzterTipp.t < NAEHER_DOPPEL_MS && p.distanceTo(letzterTipp.p) < NAEHER_DOPPEL_KM
        letzterTipp = { t: doppel ? 0 : jetzt, p: p.clone() }
        if (doppel) { naeherFliegen(k.wurzel.localToWorld(p.clone())); return }
      }
      const e = cE + p.x * 1000, n = cN - p.z * 1000
      const fd = feldJetzt
      if (k.inBrille() && fd && Math.abs(e - fd.e) <= fd.seite / 2 && Math.abs(n - fd.n) <= fd.seite / 2) { cb.current.eintauchen(); return }
      cb.current.waehlen?.(e, n)
    }
    welt.current = {
      setzeWahl,
    }
    // in der Brille gleich die neue Grösse
    if (renderer.xr.isPresenting) k.jeBild[0]()
    return () => {
      landWeg = true
      wurzel.userData.ausserLand = null
      k.wenn.tipp = null; k.wenn.daneben = null
      const i = k.jeBild.indexOf(ortSchritt); if (i >= 0) k.jeBild.splice(i, 1)
      const weg: Array<THREE.Material | undefined> = []
      for (const o of [...wurzel.children]) {
        if (o.userData.bleibt) continue
        o.traverse((x) => {
          const q = x as THREE.Mesh
          q.geometry?.dispose()
          const mats = (Array.isArray(q.material) ? q.material : [q.material]) as Array<(THREE.Material & { map?: THREE.Texture }) | undefined>
          for (const mat of mats) { mat?.map?.dispose(); weg.push(mat) }
        })
        wurzel.remove(o)
      }
      spaeterWeg([...weg, ...wandMaterialien, landWandMaterial, auslandMaterial, platteMaterial, wandWasserMaterial, lockerMaterial, ...linienMaterial, ...kurvenMaterial, mastMaterial, gipfelMast])
      welt.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b, stufe, zusatz, knoepfe])
  // mit «Sonne» an der Sockel höher (Michael, 2026-10-30: «Sobald Sonne eingeschaltet wird der Sockel etwas höher und darunter die Knöpfe für Zeitreisen»)
  useEffect(() => { (kern.current?.wurzel.userData.sockelTiefer as ((an: boolean) => void) | undefined)?.(sonnenAn && brilleAn) }, [b, stufe, zusatz, knoepfe, sonnenAn, brilleAn])

  // Gebäude und Bäume, je in einer eigenen Gruppe und mit eigenem Schalter (Michael, 2026-10-22: «separate Schalter»)
  const umweltSetzen = (art: 'gebaeude' | 'baeume') => {
    const k = kern.current
    if (!k || (stufe !== 'ort' && stufe !== 'nah')) return
    const { wurzel } = k
    const { cE, cN } = wurzel.userData.lage as { cE: number; cN: number }
    const r = [...b.teile.values()].map((t) => t.rahmen)
    const e0 = Math.min(...r.map((x) => x.e0)), e1 = Math.max(...r.map((x) => x.e0 + x.b))
    const n0 = Math.min(...r.map((x) => x.n1 - x.h)), n1 = Math.max(...r.map((x) => x.n1))
    const gruppe = new THREE.Group()
    gruppe.name = art
    let weg = false
    // je Stück des Bestands sein Rahmen und die Textur des Bodens, für die Dächer
    const bodenBilder = () => {
      const teile = [...b.teile.values()]
      return (wurzel.getObjectByName('boeden')?.children ?? []).flatMap((o) => {
        const map = ((o as THREE.Mesh).material as THREE.MeshLambertMaterial).map
        const t = teile.find((x) => x.bild === map?.image)
        return map && t ? [{ rahmen: t.rahmen, textur: map, retusche: t.retusche }] : []
      })
    }
    void probeLaden(e0, n0, e1, n1).then(async ({ gebaeude: g, baeume: bm }) => {
      const decken = art === 'gebaeude' ? await deckenIn(e0, n0, e1, n1).catch(() => []) : []
      const laub = art === 'baeume' ? await waldmischungLaden(e0, n0, e1, n1).catch(() => () => null) : () => null
      if (weg) return
      gruppe.add(...(art === 'gebaeude' ? gebaeudeNetz(g, cE, cN, e0, n0, e1, n1, bodenBilder(), decken) : baumNetz(bm, b, cE, cN, e0, n0, e1, n1, k.inBrille(), laub)))
      if (!gruppe.children.length) return
      // die Programme der Grafik übersetzen, ohne die Seite anzuhalten (wo der Browser es kann), erst dann zeigen
      await k.renderer.compileAsync(gruppe, k.kamera, k.szene).catch(() => {})
      if (!weg) wurzel.add(gruppe)
    })
    return () => {
      weg = true
      const mats: Array<THREE.Material | undefined> = []
      gruppe.traverse((x) => {
        const q = x as THREE.Mesh
        q.geometry?.dispose()
        mats.push(q.material as THREE.Material | undefined, q.customDepthMaterial)
        if (q.userData.eigeneTextur) ((q.material as THREE.MeshLambertMaterial).map)?.dispose()
      })
      spaeterWeg(mats)
      gruppe.removeFromParent()
    }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => (gebaeude ? umweltSetzen('gebaeude') : undefined), [b, stufe, gebaeude, retuschen])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => (baeume ? umweltSetzen('baeume') : undefined), [b, stufe, baeume])

  // Schalter an den Wänden, nur in der Brille und in XR (seit 2026-11-14 wieder; Michael, 2026-10-22: «die Steuerelemente an den Wänden der Modelle zu platzieren,
  // so wie Schalter, die man bedienen kann … auf allen vier Seiten»): flach auf jeder Wand im Band unter dem tiefsten Punkt, links
  // der Knöpfe + und − Höhen, Wanderwege, Gebäude und Bäume, rechts die Sonne und, wenn sie an ist, Datum, Uhrzeit und die Knöpfe
  // für die Zeit; sie drehen und wachsen mit dem Modell; als Knöpfe einer Steuerung (Michael, 2026-10-22: «wie richtige … physische
  // Knöpfe … wenn sie an sind … grün leuchten oder gelb, je nach Kategorie, oder rot … eingedrückt … abgeschaltet … mehr aus dem
  // Modell heraus»): aus dunkel und vorstehend, an eingedrückt und leuchtend mit Schein auf der Wand; Grösse und Farben gewählt
  useEffect(() => {
    const k = kern.current
    const w = k?.wurzel.userData.waende as { x0: number; x1: number; z0: number; z1: number; y: number; wand: number; zeit: number; W: number } | undefined
    if (!k || !w) return
    if (!brilleAn) return
    const { W } = w, luecke = W * 0.008
    interface Teil { zeilen: string[]; breite: number; an?: boolean; farbe?: string; knopf?: boolean; gesperrt?: boolean; leer?: boolean; aktion?: () => void }
    const umschalten = (art: Schalter) => () => cb.current.schalten(art)
    // jeder Knopf hat seinen festen Platz (Michael, 2026-10-22: «Die Knöpfe haben eine fixe Position»): was in dieser Stufe nicht
    // geht (Wanderwege in der ganzen Schweiz, Gebäude und Bäume ohne Daten, die Zeit ohne Sonne), bleibt da, aber gesperrt und dunkel
    // die Reihenfolge in drei Gruppen mit etwas Abstand dazwischen (Michael, 2026-10-30: «Orte, Gebäude, Bäume -> etwas Abstand Züge,
    // Schiffe -> etwas Abstand Wandern, Gipfel, Wolken, Wetter, Sonne»; Höhen zwischen Wandern und Gipfel, «Nimm ihn in die Mitte der anderen gelben»)
    const abstand: Teil = { zeilen: [], breite: KNOPF_ABSTAND * W, leer: true }
    const eins: Teil[] = [
      { zeilen: [tr('Orte')], breite: KNOPF_B * W, an: orte, farbe: LICHT.gelaende, aktion: umschalten('orte') },
      // wie die Wanderwege erst ab der Stufe 16 km
      ...(zuegeDa ? [abstand, { zeilen: [tr('Züge')], breite: KNOPF_B * W, an: !grob(stufe) && zuege, farbe: LICHT.zuege, gesperrt: grob(stufe),
        aktion: umschalten('zuege') },
        // Schiffe laut Fahrplan auf den Kurslinien von swissTLMRegio (Michael, 2026-10-28)
        { zeilen: [tr('Schiffe')], breite: KNOPF_B * W, an: !grob(stufe) && schiffe, farbe: LICHT.schiffe, gesperrt: grob(stufe),
          aktion: umschalten('schiffe') },
        // Autos nur im Feld von 1 km (seit 2026-11-21; Michael: «Autos nicht in der 4km Ansicht. Der Untergrund wirkt zu unscharf und die autos gestochen Scharf»)
        { zeilen: [tr('Autos')], breite: KNOPF_B * W, an: stufe === 'nah' && autos, farbe: LICHT.autos,
          gesperrt: stufe !== 'nah', aktion: umschalten('autos') },
        // Menschen auf Perrons, in Siedlungen und auf Wanderwegen (Michael, 2026-11-11: «Gerne gemäss deinen Vorschlägen umsetzen»)
        { zeilen: [tr('Menschen')], breite: KNOPF_B * W, an: (stufe === 'ort' || stufe === 'nah') && menschen, farbe: LICHT.menschen,
          gesperrt: stufe !== 'ort' && stufe !== 'nah', aktion: umschalten('menschen') }] : []),
      abstand,
      { zeilen: [tr('Wandern')], breite: KNOPF_B * W, an: !grob(stufe) && wandern, farbe: LICHT.gelaende, gesperrt: grob(stufe),
        aktion: umschalten('wandern') },
      { zeilen: [tr('Höhen')], breite: KNOPF_B * W, an: scheiben, farbe: LICHT.gelaende, aktion: umschalten('hoehen') },
      { zeilen: [tr('Gipfel')], breite: KNOPF_B * W, an: gipfel, farbe: LICHT.gelaende, aktion: umschalten('gipfel') },
      // in jeder Stufe (Michael, 2026-10-29: «Wolken auch in den Feldern 4 km und 1 km zeigen»)
      { zeilen: [tr('Wolken')], breite: KNOPF_B * W, an: wolken, farbe: LICHT.wolken, aktion: umschalten('wolken') },
      { zeilen: [tr('Wetter')], breite: KNOPF_B * W, an: windAn, farbe: LICHT.wind, aktion: umschalten('wind') },
    ]
    const zeitDa = sonnenAn && !!sonnenZeilen
    const [tagZeit] = sonnenZeilen ?? ['–, –'], komma = tagZeit.lastIndexOf(', ')
    const zeit = (art: 'stunde' | 'tag' | 'monat' | 'jetzt', um: number) => () => cb.current.zeitSchieben(art, um)
    // die zweite Reihe nur mit «Sonne» an, im Band, um das der Sockel dann höher ist, rechtsbündig unter der ersten, Datum und Uhrzeit ganz
    // rechts (Michael, 2026-10-30: «Die untere Zeile rechtsbündig machen. Datum ganz rechts»), «Jetzt» gleich daneben und gedrückt, solange die
    // Zeit die jetzige ist; alle Knöpfe gleich breit (Michael, 2026-10-29: «Stunden und Tage Knöpfe gleich breit wie andere, Jetzt auch»)
    const zwei: Teil[] = zeitDa ? [
      { zeilen: ['−1 h'], breite: KNOPF_B * W, knopf: true, aktion: zeit('stunde', -1) },
      { zeilen: ['+1 h'], breite: KNOPF_B * W, knopf: true, aktion: zeit('stunde', 1) },
      { zeilen: [tr('−1 Tag')], breite: KNOPF_B * W, knopf: true, aktion: zeit('tag', -1) },
      { zeilen: [tr('+1 Tag')], breite: KNOPF_B * W, knopf: true, aktion: zeit('tag', 1) },
      { zeilen: [tr('−1 Monat')], breite: KNOPF_B * W, knopf: true, aktion: zeit('monat', -1) },
      { zeilen: [tr('+1 Monat')], breite: KNOPF_B * W, knopf: true, aktion: zeit('monat', 1) },
      { zeilen: [tr('Jetzt')], breite: KNOPF_B * W, an: jetztAn, farbe: LICHT.sonne, aktion: zeit('jetzt', 0) },
      { zeilen: [tagZeit.slice(0, komma), tagZeit.slice(komma + 2)], breite: 0.09 * W },
    ] : []
    // je Reihe alles ohne Lücke über die Wand, so gross, wie es in der längeren Reihe Platz hat (Michael, 2026-10-30: «Bitte verteile sie auf
    // die ganze Breite, ohne die Lücke dazwischen»; + und − hängen unter der Platte); die Höhe wächst mit, an der längsten Wand bis 62 % des
    // Bands (KNOPF_WAND_ANTEIL, KNOPF_HOCH, gewählt)
    const reihen = [eins, zwei].filter((r) => r.length)
    const summeVon = (r: Teil[]) => r.reduce((a, t) => a + t.breite, 0) + luecke * Math.max(0, r.length - 1)
    const summe = Math.max(...reihen.map(summeVon))
    const fuer = (L: number) => Math.min(1, (KNOPF_WAND_ANTEIL * L) / summe)
    const lang = Math.max(w.x1 - w.x0, Math.abs(w.z0 - w.z1))
    const hoch = (w.wand * KNOPF_HOCH) / fuer(lang)
    const alle = reihen.flat().filter((t) => !t.leer)
    // je Teil ein Bild für die Vorderseite, auf allen vier Wänden dasselbe; an leuchtet es in der Farbe seiner Art, aus ist es dunkel
    const PX = 128
    // nurSchrift: die Schrift allein auf Schwarz, als eigenes Licht der Beschriftung
    const zeichnen = (t: Teil, an: boolean, nurSchrift = false) => {
      const c = document.createElement('canvas'), x = c.getContext('2d')!
      c.height = PX; c.width = Math.round(PX * t.breite / hoch)
      x.fillStyle = nurSchrift ? '#000000' : t.gesperrt ? (t.an === undefined && !t.knopf ? '#0c0f12' : '#262626') : t.knopf ? KARMIN : t.an === undefined ? '#10161c' : an ? t.farbe! : '#3a3a3a'
      x.fillRect(0, 0, c.width, c.height)
      if (an && t.an !== undefined && !nurSchrift) {
        // in der Mitte heller, zum Rand satter: wie ein Licht hinter der Kappe
        const v = x.createRadialGradient(c.width / 2, c.height / 2, 0, c.width / 2, c.height / 2, c.width / 2)
        v.addColorStop(0, 'rgba(255,255,255,0.55)'); v.addColorStop(1, 'rgba(255,255,255,0)')
        x.fillStyle = v; x.fillRect(0, 0, c.width, c.height)
      }
      x.fillStyle = t.gesperrt ? '#5c5c5c' : t.knopf ? '#ffffff' : t.an === undefined ? '#d8f5dc' : an ? '#1d1d1d' : '#c8c8c8'
      x.textAlign = 'center'
      // so gross, wie die Zeile in den Knopf passt (er ist jetzt höher und schmaler im Verhältnis)
      let px = t.zeilen.length > 1 ? 34 : 44
      x.font = `bold ${px}px Helvetica, system-ui, sans-serif`
      const breitest = Math.max(...t.zeilen.map((z) => x.measureText(z).width))
      if (breitest > c.width - 20) { px = Math.max(16, Math.floor(px * (c.width - 20) / breitest)); x.font = `bold ${px}px Helvetica, system-ui, sans-serif` }
      t.zeilen.forEach((z, i) => x.fillText(z, c.width / 2, c.height / 2 - (t.zeilen.length - 1) * px * 0.55 + i * px * 1.1 + px * 0.35, c.width - 16))
      // ein feiner schwarzer Rand um jede Fläche (Michael, 2026-10-22: «eine minime schwarze Umrahmung»)
      x.strokeStyle = '#000000'; x.lineWidth = 5; x.strokeRect(2.5, 2.5, c.width - 5, c.height - 5)
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
      return tex
    }
    const bild = (t: Teil, an: boolean) => {
      const tex = zeichnen(t, an)
      // was leuchtet (eingeschaltet, die Anzeige der Zeit), hängt nicht vom Licht ab; der Rest ist ein Knopf im Licht, seine
      // Schrift leuchtet aber schwach von selbst, damit man sie auch im Dunkeln und in der Nacht lesen kann (Michael, 2026-10-24:
      // «Nicht aktive Tasten sollen aber so leuchten, dass man es trotzdem lesen kann»)
      if (an || t.an === undefined) return new THREE.MeshBasicMaterial({ map: tex })
      return new THREE.MeshLambertMaterial({ map: tex, emissive: '#ffffff', emissiveMap: zeichnen(t, an, true), emissiveIntensity: SCHRIFT_LEUCHTET })
    }
    // ein Schein auf der Wand um einen eingeschalteten Knopf
    const scheinBild = (farbe: string) => {
      const c = document.createElement('canvas'), x = c.getContext('2d')!
      c.width = c.height = 128
      const v = x.createRadialGradient(64, 64, 20, 64, 64, 64)
      v.addColorStop(0, farbe); v.addColorStop(1, 'rgba(0,0,0,0)')
      x.fillStyle = v; x.fillRect(0, 0, 128, 128)
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
      return new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 })
    }
    const seite = new THREE.MeshLambertMaterial({ color: '#2a2a2a' }), fassung = new THREE.MeshLambertMaterial({ color: '#141414' })
    const teile = alle.map((t) => {
      const an = !!t.an
      // aus steht der Knopf heraus, an ist er eingedrückt; die Anzeige der Zeit liegt flach in der Wand
      const tiefe = t.an === undefined && !t.knopf ? KNOPF_FLACH * W : an ? KNOPF_DRIN * W : KNOPF_DRAUSSEN * W
      const vorne = bild(t, an)
      const seiten = an ? new THREE.MeshBasicMaterial({ color: t.farbe }) : seite
      return {
        t, tiefe, vorne, seiten,
        kappe: new THREE.BoxGeometry(t.breite, hoch, tiefe),
        rahmen: new THREE.PlaneGeometry(t.breite + W * 0.006, hoch + W * 0.006),
        schein: an && t.farbe ? { geo: new THREE.PlaneGeometry(t.breite + W * 0.05, hoch + W * 0.05), stoff: scheinBild(t.farbe) } : null,
      }
    })
    // Lage entlang der Wand: von links nach rechts in der Mitte; an einer kürzeren Wand (die ganze Schweiz von Norden nach Süden,
    // angesetzte Stücke) alles so viel kleiner, dass es Platz hat
    // Lage entlang der Wand: die erste Reihe in der Mitte im Band der Wand, die zweite darunter im Band für die Zeit, rechts bündig mit ihr; an einer
    // kürzeren Wand (die ganze Schweiz von Norden nach Süden, angesetzte Stücke) alles so viel kleiner, dass es Platz hat
    const lagenAn = (L: number) => {
      const f = fuer(L)
      const lagen = new Map<Teil, [number, number]>()
      reihen.forEach((r, ri) => {
        let u = ri === 0 ? -f * summeVon(r) / 2 : f * (summeVon(reihen[0]) / 2 - summeVon(r))
        const y = ri === 0 ? w.y : w.y - w.wand / 2 - w.zeit / 2
        for (const t of r) { lagen.set(t, [u + f * t.breite / 2, y]); u += f * (t.breite + luecke) }
      })
      return { f, lagen }
    }
    const gruppe = new THREE.Group()
    gruppe.name = 'schalter'
    const cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2
    const waende: Array<[number, number, number, number, number]> = [
      [cx, w.z0, 0, 1, w.x1 - w.x0], [cx, w.z1, 0, -1, w.x1 - w.x0], [w.x1, cz, 1, 0, w.z0 - w.z1], [w.x0, cz, -1, 0, w.z0 - w.z1]]
    for (const [mx, mz, nx, nz, L] of waende) {
      const dreh = Math.atan2(nx, nz), qx = Math.cos(dreh), qz = -Math.sin(dreh), { f, lagen } = lagenAn(L)
      const nach = new THREE.Vector3(nx, 0, nz)
      // ein Teil um so viel vor der Wand (in Einheiten des Modells, schon mit f)
      const setzen = (m: THREE.Mesh, [u, y]: [number, number], vor: number) => {
        m.position.set(mx + qx * u + nx * vor, y, mz + qz * u + nz * vor)
        m.scale.setScalar(f)
        m.rotation.y = dreh
        m.visible = false
        m.userData.nach = nach
        gruppe.add(m)
      }
      teile.forEach(({ t, tiefe, vorne, seiten, kappe, rahmen, schein }) => {
        const lage = lagen.get(t)!
        if (t.an !== undefined || t.knopf) setzen(new THREE.Mesh(rahmen, fassung), lage, W * 0.0006)
        if (schein) setzen(new THREE.Mesh(schein.geo, schein.stoff), lage, W * 0.001)
        const m = new THREE.Mesh(kappe, [seiten, seiten, seiten, seiten, vorne, seiten])
        setzen(m, lage, f * tiefe / 2 + W * 0.0008)
        // jeder Druck klickt: ein Schalter rastet ein oder löst sich, ein Taster für die Zeit federt zurück
        m.userData.aktion = t.aktion && !t.gesperrt && (() => { knopfTon(!!t.knopf || !t.an); t.aktion!() })
        m.userData.text = t.zeilen.join(' ')
      })
    }
    k.wurzel.add(gruppe)
    return () => {
      gruppe.removeFromParent()
      for (const x of teile) {
        x.kappe.dispose(); x.rahmen.dispose(); x.vorne.map?.dispose()
        if (x.vorne instanceof THREE.MeshLambertMaterial) x.vorne.emissiveMap?.dispose()
        x.vorne.dispose()
        if (x.seiten !== seite) x.seiten.dispose()
        if (x.schein) { x.schein.geo.dispose(); x.schein.stoff.map?.dispose(); x.schein.stoff.dispose() }
      }
      seite.dispose(); fassung.dispose()
    }
  }, [b, stufe, zusatz, knoepfe, scheiben, orte, gipfel, wandern, gebaeude, baeume, umweltHier, sonnenAn, sonnenZeilen, jetztAn, windAn, zuege, zuegeDa, schiffe, autos, menschen, wolken, brilleAn])
  // auf Augenhöhe: auf dem Bildschirm an der Stelle, die die Kamera anschaut, in der Brille unter dem Kopf (ausserhalb des Modells in seiner Mitte);
  // danach stellt ein Tipp ins Gelände an diese Stelle
  useEffect(() => {
    const k = kern.current
    if (!k || !stehen) return
    stehenAn = true
    const brille = k.renderer.xr.isPresenting
    const p = k.wenn.stehenStart ?? (brille ? k.wurzel.worldToLocal(k.renderer.xr.getCamera().getWorldPosition(new THREE.Vector3())) : k.steuerung.target.clone())
    k.wenn.stehenStart = null
    const lage = k.wurzel.userData.lage as { cE: number; cN: number }
    const e = lage.cE + p.x * 1000, n = lage.cN - p.z * 1000
    if (![...b.teile.values()].some((t) => imRaster(t.raster, e, n))) p.set(0, 0, 0)
    k.stehenSetzen(p)
    k.wenn.stehen = (q) => k.stehenSetzen(q)
    return () => { k.wenn.stehen = null; k.stehenSetzen(null); stehenAn = false }
  }, [stehen, b])
  // zu zweit (Michael, 2026-11-10, Vorschlag 13): die eigene Lage in LV95 und Meter über Meer; die anderen als Figur mit Kopf und Blickrichtung, dazu
  // ein Strahl dorthin, wohin sie zeigen, mit einem Ring; sanft nachgeführt, weil jede Sekunde nur eine Lage kommt (Gestalt, Grösse, Farbe gewählt)
  useEffect(() => {
    if (!lageRef) return
    lageRef.current = () => {
      const k = kern.current, lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
      if (!k || !lage) return null
      const l = k.lageJetzt(), zu = (v: THREE.Vector3): Punkt => [lage.cE + v.x * 1000, lage.cN - v.z * 1000, v.y * 1000]
      return { kopf: zu(l.kopf), blick: zu(l.blick), zeigt: l.zeigt ? zu(l.zeigt) : null, brille: l.brille, fuehrt: false }
    }
    return () => { lageRef.current = null }
  }, [lageRef])
  // die Kamera einer gemerkten Ansicht, sobald ihr Feld steht (nach dem Blick, den die Stufe von sich aus setzt); nicht in der Brille
  useEffect(() => {
    const a = ansichtKamera, k = kern.current, lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!a || !k || !lage || a.stufe !== stufe || k.renderer.xr.isPresenting) return
    if (a.feld && (Math.abs(b.anker.e - a.feld[0]) > 1 || Math.abs(b.anker.n - a.feld[1]) > 1)) return
    const zu = (q: Punkt) => k.wurzel.localToWorld(new THREE.Vector3((q[0] - lage.cE) / 1000, q[2] / 1000, -(q[1] - lage.cN) / 1000))
    k.kamera.position.copy(zu(a.kopf)); k.steuerung.target.copy(zu(a.blick)); k.steuerung.update()
    ansichtKamera = null
  }, [b, stufe, ansichtTick])
  const andereRef = useRef(andere)
  andereRef.current = andere
  const folgeRef = useRef(folgeId)
  folgeRef.current = folgeId
  const blickLosRef = useRef(blickLos)
  blickLosRef.current = blickLos
  // mit dem Blick des Führenden: Kamera und Ziel gleiten zu seinem Kopf und Blick (jede Sekunde kommt eine Lage); dreht oder zoomt man selbst
  // (mehr als FOLGEN_LOS_PX mit gedrückter Maus oder Finger, oder das Mausrad), endet es; ein Tipp ohne Bewegung nicht; nicht in der Brille und nicht auf Augenhöhe
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!k || !lage) return
    const lokal = (p: Punkt) => new THREE.Vector3((p[0] - lage.cE) / 1000, p[2] / 1000, -(p[1] - lage.cN) / 1000)
    const el = k.renderer.domElement
    let gedrueckt: { x: number; y: number } | null = null, zeit = performance.now()
    const los = () => { if (folgeRef.current) blickLosRef.current?.() }
    const runter = (e: PointerEvent) => { gedrueckt = { x: e.clientX, y: e.clientY } }
    const ziehen = (e: PointerEvent) => { if (gedrueckt && Math.hypot(e.clientX - gedrueckt.x, e.clientY - gedrueckt.y) > FOLGEN_LOS_PX) los() }
    const hoch = () => { gedrueckt = null }
    el.addEventListener('pointerdown', runter)
    el.addEventListener('pointermove', ziehen)
    addEventListener('pointerup', hoch)
    el.addEventListener('wheel', los, { passive: true })
    const schritt = () => {
      const jetzt = performance.now(), f = 1 - Math.exp(-((jetzt - zeit) / 1000) * FOLGEN_JE_S)
      zeit = jetzt
      const a = folgeRef.current ? andereRef.current.find((x) => x.id === folgeRef.current) : undefined
      if (!a || k.renderer.xr.isPresenting || stehenAn) return
      k.kamera.position.lerp(lokal(a.kopf), f)
      k.steuerung.target.lerp(lokal(a.blick), f)
    }
    k.jeBild.push(schritt)
    return () => {
      const i = k.jeBild.indexOf(schritt); if (i >= 0) k.jeBild.splice(i, 1)
      el.removeEventListener('pointerdown', runter)
      el.removeEventListener('pointermove', ziehen)
      removeEventListener('pointerup', hoch)
      el.removeEventListener('wheel', los)
    }
  }, [b, stufe])
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!k || !lage) return
    const gruppe = new THREE.Group()
    gruppe.name = 'andere'
    k.wurzel.add(gruppe)
    const stoff = new THREE.MeshBasicMaterial({ color: ANDERE_FARBE, depthTest: false, transparent: true, opacity: 0.9 })
    const kopfGeo = new THREE.SphereGeometry(1, 16, 12), naseGeo = new THREE.ConeGeometry(0.45, 1.1, 12).rotateX(-Math.PI / 2).translate(0, 0, -1.2)
    const ringGeo = new THREE.RingGeometry(0.7, 1, 28).rotateX(-Math.PI / 2)
    const figuren = new Map<string, { g: THREE.Group; kopf: THREE.Vector3; blick: THREE.Vector3; zeigt: THREE.Vector3 | null; strahl: THREE.Line; ring: THREE.Mesh }>()
    const lokal = (p: Punkt) => new THREE.Vector3((p[0] - lage.cE) / 1000, p[2] / 1000, -(p[1] - lage.cN) / 1000)
    let zeit = performance.now()
    const schritt = () => {
      const jetzt = performance.now(), f = 1 - Math.exp(-((jetzt - zeit) / 1000) * 4)
      zeit = jetzt
      const da = new Set<string>()
      for (const a of andereRef.current) {
        da.add(a.id)
        let fig = figuren.get(a.id)
        if (!fig) {
          const g = new THREE.Group()
          const kopf = new THREE.Mesh(kopfGeo, stoff), nase = new THREE.Mesh(naseGeo, stoff)
          kopf.renderOrder = nase.renderOrder = 21
          const kopfGruppe = new THREE.Group(); kopfGruppe.name = 'kopf'; kopfGruppe.add(kopf, nase); g.add(kopfGruppe)
          const strahl = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
            new THREE.LineBasicMaterial({ color: ANDERE_FARBE, depthTest: false, transparent: true, opacity: 0.8 }))
          strahl.frustumCulled = false; strahl.renderOrder = 21
          const ring = new THREE.Mesh(ringGeo, stoff); ring.renderOrder = 21
          g.add(strahl, ring); gruppe.add(g)
          fig = { g, kopf: lokal(a.kopf), blick: lokal(a.blick), zeigt: a.zeigt ? lokal(a.zeigt) : null, strahl, ring }
          figuren.set(a.id, fig)
        }
        fig.kopf.lerp(lokal(a.kopf), f); fig.blick.lerp(lokal(a.blick), f)
        if (a.zeigt) fig.zeigt = fig.zeigt ? fig.zeigt.lerp(lokal(a.zeigt), f) : lokal(a.zeigt); else fig.zeigt = null
        // Grösse: auf dem Bildschirm gleich gross im Bild, in der Brille 1,5 cm auf dem Tisch, auf Augenhöhe 12 cm
        const brille = k.renderer.xr.isPresenting, s = k.wurzel.scale.x
        const auge = (brille ? k.renderer.xr.getCamera() : k.kamera).getWorldPosition(new THREE.Vector3())
        const r = brille ? (stehenAn ? 0.12 : 0.015) / s : Math.max(0.0005, k.wurzel.localToWorld(fig.kopf.clone()).distanceTo(auge) * ANDERE_BILD)
        const kg = fig.g.getObjectByName('kopf')!
        kg.position.copy(fig.kopf); kg.scale.setScalar(r); kg.lookAt(k.wurzel.localToWorld(fig.blick.clone()))
        kg.rotateY(Math.PI)
        // wessen Blick man folgt, dessen Kopf sitzt in der Kamera
        // wer folgt, sitzt mit seinem Kopf in der eigenen Kamera: dort nicht zeichnen (näher als 5 % des Abstands zum Ziel)
        const inMir = !brille && fig.kopf.distanceTo(k.kamera.position) < k.kamera.position.distanceTo(k.steuerung.target) * 0.05
        kg.visible = !(a.id === folgeRef.current && !brille && !stehenAn) && !inMir
        fig.strahl.visible = fig.ring.visible = !!fig.zeigt
        if (fig.zeigt) {
          const pos = fig.strahl.geometry.attributes.position as THREE.BufferAttribute
          pos.setXYZ(0, fig.kopf.x, fig.kopf.y, fig.kopf.z); pos.setXYZ(1, fig.zeigt.x, fig.zeigt.y, fig.zeigt.z); pos.needsUpdate = true
          fig.ring.position.copy(fig.zeigt); fig.ring.scale.setScalar(r * 1.5)
        }
      }
      for (const [id, fig] of figuren) if (!da.has(id)) { gruppe.remove(fig.g); fig.strahl.geometry.dispose(); (fig.strahl.material as THREE.Material).dispose(); figuren.delete(id) }
    }
    k.jeBild.push(schritt)
    return () => {
      const i = k.jeBild.indexOf(schritt); if (i >= 0) k.jeBild.splice(i, 1)
      k.wurzel.remove(gruppe)
      for (const fig of figuren.values()) { fig.strahl.geometry.dispose(); (fig.strahl.material as THREE.Material).dispose() }
      stoff.dispose(); kopfGeo.dispose(); naseGeo.dispose(); ringGeo.dispose()
    }
  }, [b, stufe])
  // für den Ich-Blick in der Brille: die Stufe und wo Wasser ist (Seen aus data/seen.json ohne Inseln, Flüsse aus data/kartengrund.json bis ICH_FLUSS_M
  // daneben, deren Breite in keiner unserer Quellen steht)
  useEffect(() => {
    const k = kern.current
    if (!k) return
    k.wurzel.userData.stufe = stufe
    const lage = k.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!lage || !zusatz || stufe !== 'nah') { k.wurzel.userData.wasserBei = undefined; return }
    const r = [...b.teile.values()].map((t) => t.rahmen)
    const e0 = Math.min(...r.map((x) => x.e0)) - 500, e1 = Math.max(...r.map((x) => x.e0 + x.b)) + 500
    const n0 = Math.min(...r.map((x) => x.n1 - x.h)) - 500, n1 = Math.max(...r.map((x) => x.n1)) + 500
    const zug = (z: { start: [number, number]; d: number[] }) => {
      let [la, lo] = z.start
      const q: Array<[number, number]> = [lv95(la / 1e5, lo / 1e5) as [number, number]]
      for (let i = 0; i + 1 < z.d.length; i += 2) { la += z.d[i]; lo += z.d[i + 1]; q.push(lv95(la / 1e5, lo / 1e5) as [number, number]) }
      return q
    }
    const imKasten = (q: Array<[number, number]>) => q.some(([e, n]) => e > e0 && e < e1 && n > n0 && n < n1)
    const inRing = (ring: Array<[number, number]>, e: number, n: number) => {
      let innen = false
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [ae, an] = ring[i], [ce, cn] = ring[j]
        if (an > n !== cn > n && e < ((ce - ae) * (n - an)) / (cn - an) + ae) innen = !innen
      }
      return innen
    }
    const seen = zusatz.seen.seen.map((x) => x.ringe.map(zug)).filter((ringe) => ringe.length && (imKasten(ringe[0]) || inRing(ringe[0], (e0 + e1) / 2, (n0 + n1) / 2)))
    const fluesse = (zusatz.fluesse ?? []).map(zug).filter(imKasten)
    k.wurzel.userData.wasserBei = (x: number, z: number) => {
      const e = lage.cE + x * 1000, n = lage.cN - z * 1000
      if (seen.some(([aussen, ...inseln]) => inRing(aussen, e, n) && !inseln.some((i) => inRing(i, e, n)))) return true
      for (const q of fluesse) for (let i = 1; i < q.length; i++) {
        const [ae, an] = q[i - 1], [ce, cn] = q[i], dx = ce - ae, dy = cn - an, l2 = dx * dx + dy * dy
        const t = l2 ? Math.max(0, Math.min(1, ((e - ae) * dx + (n - an) * dy) / l2)) : 0
        if (Math.hypot(e - ae - t * dx, n - an - t * dy) < ICH_FLUSS_M) return true
      }
      return false
    }
  }, [stufe, b, zusatz])

  // die Wanderwege: auf das Gelände des Bestands gelegt, zwischen den Punkten so dicht wie sein Raster, damit sie nicht
  // im Hang verschwinden; in einer Gruppe, deren Höhe mit dem Faktor wächst
  useEffect(() => {
    const k = kern.current
    if (!k || !wandern || grob(stufe)) return
    const { wurzel } = k
    const { cE, cN } = wurzel.userData.lage as { cE: number; cN: number }
    const teile = [...b.teile.values()]
    const r = teile.map((t) => t.rahmen)
    const e0 = Math.min(...r.map((x) => x.e0)), e1 = Math.max(...r.map((x) => x.e0 + x.b))
    const n0 = Math.min(...r.map((x) => x.n1 - x.h)), n1 = Math.max(...r.map((x) => x.n1))
    const schritt = Math.min(...teile.map((t) => t.raster.m))
    const weiteKm = (wurzel.userData.weiteKm as number) || 1
    const gruppe = new THREE.Group()
    gruppe.name = 'wanderwege'
    let weg = false
    void wanderwegeLaden(e0, n0, e1, n1).then((d) => {
      if (weg || !d) return
      const je = new Map<number, number[]>()
      const drin = (e: number, n: number) => e >= e0 && e <= e1 && n >= n0 && n <= n1
      const heben = weiteKm * 0.0008
      for (const w of d.wege) {
        const l = je.get(w.art) ?? []
        je.set(w.art, l)
        for (let i = 0; i + 3 < w.p.length; i += 2) {
          const ae = w.p[i], an = w.p[i + 1], be = w.p[i + 2], bn = w.p[i + 3]
          if (!drin(ae, an) || !drin(be, bn)) continue
          const st = Math.max(1, Math.ceil(Math.hypot(be - ae, bn - an) / schritt))
          let pe = ae, pn = an, pz = bestandHoehe(b, ae, an)
          for (let s2 = 1; s2 <= st; s2++) {
            const t = s2 / st, qe = ae + t * (be - ae), qn = an + t * (bn - an), qz = bestandHoehe(b, qe, qn)
            l.push((pe - cE) / 1000, pz / 1000 + heben, -(pn - cN) / 1000, (qe - cE) / 1000, qz / 1000 + heben, -(qn - cN) / 1000)
            pe = qe; pn = qn; pz = qz
          }
        }
      }
      for (const [art, l] of je) {
        if (!l.length) continue
        const geo = new LineSegmentsGeometry()
        geo.setPositions(l)
        const linie = new LineSegments2(geo, new LineMaterial({ color: WANDER_FARBEN[art] ?? '#e6a800', linewidth: WANDER_PX }))
        linie.renderOrder = 4
        gruppe.add(linie)
      }
      if (gruppe.children.length) wurzel.add(gruppe)
    })
    return () => {
      weg = true
      const mats: Array<THREE.Material | undefined> = []
      gruppe.traverse((x) => {
        const q = x as THREE.Mesh
        q.geometry?.dispose()
        mats.push(q.material as THREE.Material | undefined)
      })
      spaeterWeg(mats)
      gruppe.removeFromParent()
    }
  }, [b, stufe, wandern])

  // der Verlauf eines Tunnels: gestrichelt auf das Gelände gelegt wie die Wanderwege (so dicht wie das Raster), nur im Modell,
  // Strich und Lücke nach der Breite des Modells (STRICH_*, gewählt; Michael, 2026-11-07: «Die Strecke mit einer gestrichelten Linie anzeigen»)
  useEffect(() => {
    const k = kern.current
    if (!k || !strich || strich.length < 2) return
    const { wurzel } = k
    const { cE, cN } = wurzel.userData.lage as { cE: number; cN: number }
    const teile = [...b.teile.values()]
    const r = teile.map((t) => t.rahmen)
    const e0 = Math.min(...r.map((x) => x.e0)), e1 = Math.max(...r.map((x) => x.e0 + x.b))
    const n0 = Math.min(...r.map((x) => x.n1 - x.h)), n1 = Math.max(...r.map((x) => x.n1))
    const schritt = Math.min(...teile.map((t) => t.raster.m))
    const weiteKm = (wurzel.userData.weiteKm as number) || 1
    const heben = weiteKm * 0.0012
    const drin = (e: number, n: number) => e >= e0 && e <= e1 && n >= n0 && n <= n1
    const gruppe = new THREE.Group()
    gruppe.name = 'strichlinie'
    // je zusammenhängendes Stück im Modell eine Linie, damit die Striche durchlaufen
    let l: number[] = []
    const fertig = () => {
      if (l.length >= 6) {
        const geo = new LineGeometry()
        geo.setPositions(l)
        const mat = new LineMaterial({ color: STRICH_FARBE, linewidth: STRICH_PX, dashed: true,
          dashSize: weiteKm * STRICH_ANTEIL, gapSize: weiteKm * STRICH_LUECKE, depthTest: false })
        const linie = new Line2(geo, mat)
        linie.computeLineDistances()
        linie.renderOrder = 6
        gruppe.add(linie)
      }
      l = []
    }
    for (let i = 1; i < strich.length; i++) {
      const [ae, an] = strich[i - 1], [be, bn] = strich[i]
      const st = Math.max(1, Math.ceil(Math.hypot(be - ae, bn - an) / schritt))
      for (let s2 = i === 1 ? 0 : 1; s2 <= st; s2++) {
        const t = s2 / st, qe = ae + t * (be - ae), qn = an + t * (bn - an)
        if (!drin(qe, qn)) { fertig(); continue }
        l.push((qe - cE) / 1000, bestandHoehe(b, qe, qn) / 1000 + heben, -(qn - cN) / 1000)
      }
    }
    fertig()
    if (gruppe.children.length) wurzel.add(gruppe)
    return () => {
      const mats: Array<THREE.Material | undefined> = []
      gruppe.traverse((x) => {
        const q = x as THREE.Mesh
        q.geometry?.dispose()
        mats.push(q.material as THREE.Material | undefined)
      })
      spaeterWeg(mats)
      gruppe.removeFromParent()
    }
  }, [b, stufe, strich])

  // Zeichnen zu zweit (Michael, 2026-11-16): ein Tipp ins Gelände geht an das Werkzeug statt ein Feld zu wählen
  const zeichnenRef = useRef(zeichnenKlick)
  zeichnenRef.current = zeichnenKlick
  const zeichnenAn = !!zeichnenKlick
  useEffect(() => {
    const k = kern.current
    if (!k || !zeichnenAn) return
    const { cE, cN } = k.wurzel.userData.lage as { cE: number; cN: number }
    k.wenn.zeichnen = (p) => zeichnenRef.current?.(cE + p.x * 1000, cN - p.z * 1000, ((k.wurzel.userData.weiteKm as number) || 1) * 1000)
    return () => { k.wenn.zeichnen = null }
  }, [b, stufe, zeichnenAn])
  // die Zeichnungen: wie der Tunnel auf das Gelände gelegt und durch Berge sichtbar, Karmin; Stecknadeln als Mast mit Kopf und Schild, Flächen halb durchsichtig
  const zeichnungenText = JSON.stringify(zeichnungen)
  useEffect(() => {
    const k = kern.current
    const liste = JSON.parse(zeichnungenText) as Zeichnung[]
    if (!k || !liste.length) return
    const { wurzel } = k
    const { cE, cN } = wurzel.userData.lage as { cE: number; cN: number }
    const teile = [...b.teile.values()]
    const r = teile.map((t) => t.rahmen)
    const e0 = Math.min(...r.map((x) => x.e0)), e1 = Math.max(...r.map((x) => x.e0 + x.b))
    const n0 = Math.min(...r.map((x) => x.n1 - x.h)), n1 = Math.max(...r.map((x) => x.n1))
    const schritt = Math.min(...teile.map((t) => t.raster.m))
    const weiteKm = (wurzel.userData.weiteKm as number) || 1
    const heben = weiteKm * 0.0012
    const drin = (e: number, n: number) => e >= e0 && e <= e1 && n >= n0 && n <= n1
    const pkt = (e: number, n: number, dazu = heben) => new THREE.Vector3((e - cE) / 1000, bestandHoehe(b, e, n) / 1000 + dazu, -(n - cN) / 1000)
    const gruppe = new THREE.Group()
    gruppe.name = 'zeichnungen'
    const linie = (punkte: Array<[number, number]>, zu: boolean, entwurf: boolean) => {
      const q = zu ? [...punkte, punkte[0]] : punkte
      let l: number[] = []
      const fertig = () => {
        if (l.length >= 6) {
          const geo = new LineGeometry(); geo.setPositions(l)
          const mat = new LineMaterial({ color: STRICH_FARBE, linewidth: ZEICHNEN_PX, depthTest: false, dashed: entwurf,
            dashSize: weiteKm * STRICH_ANTEIL, gapSize: weiteKm * STRICH_LUECKE })
          const ln = new Line2(geo, mat); ln.computeLineDistances(); ln.renderOrder = 7
          gruppe.add(ln)
        }
        l = []
      }
      for (let i = 1; i < q.length; i++) {
        const [ae, an] = q[i - 1], [be, bn] = q[i]
        const st = Math.max(1, Math.min(400, Math.ceil(Math.hypot(be - ae, bn - an) / schritt)))
        for (let s2 = i === 1 ? 0 : 1; s2 <= st; s2++) {
          const t = s2 / st, qe = ae + t * (be - ae), qn = an + t * (bn - an)
          if (!drin(qe, qn)) { fertig(); continue }
          const v = pkt(qe, qn); l.push(v.x, v.y, v.z)
        }
      }
      fertig()
      // die Punkte des Entwurfs als kleine Kugeln
      if (entwurf) for (const [e, n] of punkte) if (drin(e, n)) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(weiteKm * 0.004, 12, 8), new THREE.MeshBasicMaterial({ color: STRICH_FARBE, depthTest: false }))
        m.position.copy(pkt(e, n)); m.renderOrder = 8; gruppe.add(m)
      }
    }
    const flaeche = (punkte: Array<[number, number]>) => {
      // in Dreiecke zerlegt, jedes so fein geteilt, dass die Fläche dem Gelände folgt
      const ecken = punkte.map(([e, n]) => new THREE.Vector2(e, n))
      if (THREE.ShapeUtils.isClockWise(ecken)) ecken.reverse()
      const dreiecke = THREE.ShapeUtils.triangulateShape(ecken, [])
      const pos: number[] = [], fein = weiteKm * 1000 / 60
      for (const [a, c, d] of dreiecke) {
        const A = ecken[a], B = ecken[c], C = ecken[d]
        const nn = Math.max(1, Math.min(30, Math.ceil(Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) / fein)))
        const at = (i: number, j: number) => { const u = i / nn, w = j / nn; const e = A.x + u * (B.x - A.x) + w * (C.x - A.x), n = A.y + u * (B.y - A.y) + w * (C.y - A.y); return pkt(e, n) }
        for (let i = 0; i < nn; i++) for (let j = 0; j < nn - i; j++) {
          for (const v of [at(i, j), at(i + 1, j), at(i, j + 1)]) pos.push(v.x, v.y, v.z)
          if (i + j < nn - 1) for (const v of [at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]) pos.push(v.x, v.y, v.z)
        }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: STRICH_FARBE, transparent: true, opacity: ZEICHNEN_FLAECHE_DECKT, depthTest: false, depthWrite: false, side: THREE.DoubleSide }))
      m.renderOrder = 6; gruppe.add(m)
    }
    const nadel = (e: number, n: number, text: string) => {
      if (!drin(e, n)) return
      const fuss = pkt(e, n, 0), hoch = weiteKm * ZEICHNEN_NADEL
      const geo = new LineGeometry(); geo.setPositions([fuss.x, fuss.y, fuss.z, fuss.x, fuss.y + hoch, fuss.z])
      const mast = new Line2(geo, new LineMaterial({ color: STRICH_FARBE, linewidth: ZEICHNEN_PX, depthTest: false })); mast.renderOrder = 7
      gruppe.add(mast)
      const c = document.createElement('canvas'), x = c.getContext('2d')!
      const px = 26, schrift = `bold ${px}px Helvetica, system-ui, sans-serif`
      x.font = schrift; c.width = Math.ceil(x.measureText(text).width) + 22; c.height = px + 14
      x.font = schrift; x.fillStyle = STRICH_FARBE; x.beginPath(); x.roundRect(0, 0, c.width, c.height, SCHILD_RUND_PX); x.fill()
      x.fillStyle = '#ffffff'; x.fillText(text, 11, px + 1)
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, sizeAttenuation: false }))
      sp.scale.set(c.width * 0.00085, c.height * 0.00085, 1); sp.center.set(0.5, 0)
      sp.position.set(fuss.x, fuss.y + hoch, fuss.z); sp.renderOrder = 8
      gruppe.add(sp)
    }
    for (const z of liste) {
      if (z.art === 'punkt' && z.p[0]) nadel(z.p[0][0], z.p[0][1], z.text ?? '')
      else if (z.art === 'linie' && z.p.length >= 2) linie(z.p, false, !!z.entwurf)
      else if (z.art === 'flaeche') {
        if (z.p.length >= 3 && !z.entwurf) flaeche(z.p)
        if (z.p.length >= 2) linie(z.p, !z.entwurf && z.p.length >= 3, !!z.entwurf)
        else if (z.p.length === 1) linie([z.p[0], z.p[0]], false, true)
      }
      if (z.art === 'linie' && z.p.length === 1) linie([z.p[0], z.p[0]], false, true)
    }
    if (gruppe.children.length) wurzel.add(gruppe)
    return () => {
      gruppe.removeFromParent()
      gruppe.traverse((x) => {
        const q = x as THREE.Mesh
        q.geometry?.dispose()
        const m = q.material as (THREE.Material & { map?: THREE.Texture | null }) | undefined
        m?.map?.dispose(); m?.dispose()
      })
    }
  }, [b, stufe, zeichnungenText])

  // Namen der Gewässer (Michael, 2026-11-08: «Wäre es nicht ein absoluter Mehrwert wenn Gewässer … eingeblendet würden?», «Ohne Knopf und immer
  // einblenden. Nicht zwingend dunkelblau sondern dunkler in der jeweiligen Seefarbe», dann «schwebend wie Gipfel und Orte aber ohne Schild und Masten.
  // Kursiv passt. Etwas dunkler als das jeweilige Gewässer. Erst einblenden wen Platz auf dem Gewässer da ist. Drehung der Karte mitberücksichtigen. Bei
  // Flüssen erst relevant auf den letzten beiden Zoomstufen»): Seen aus data/seen.json (Name und Ufer laut swissTLMRegio, ohne den Platzhalter N_P),
  // Flüsse aus data/kartengrund.json nur in den Feldern von 4 km und 1 km; kursiv in der Farbe des Luftbilds an dieser Stelle, abgedunkelt; ein Name
  // erscheint nur, wenn er im Bild ganz auf dem See liegt (bei Flüssen: der Fluss läuft unter dem ganzen Namen durch), neu geprüft, wenn die Kamera ruht
  useEffect(() => {
    const k = kern.current
    if (!k || !zusatz) return
    const { wurzel } = k
    const { cE, cN } = wurzel.userData.lage as { cE: number; cN: number }
    const teile = [...b.teile.values()]
    const r = teile.map((t) => t.rahmen)
    const e0 = Math.min(...r.map((x) => x.e0)), e1 = Math.max(...r.map((x) => x.e0 + x.b))
    const n0 = Math.min(...r.map((x) => x.n1 - x.h)), n1 = Math.max(...r.map((x) => x.n1))
    const weite = Math.max(e1 - e0, n1 - n0)
    const drin = (e: number, n: number, rand = 0) => e > e0 + rand && e < e1 - rand && n > n0 + rand && n < n1 - rand
    const zug = (z: { start: [number, number]; d: number[] }) => {
      let [la, lo] = z.start
      const p: Array<[number, number]> = [lv95(la / 1e5, lo / 1e5) as [number, number]]
      for (let i = 0; i + 1 < z.d.length; i += 2) { la += z.d[i]; lo += z.d[i + 1]; p.push(lv95(la / 1e5, lo / 1e5) as [number, number]) }
      return p
    }
    // die Farbe des Luftbilds an einer Stelle (sRGB), gemittelt über einige Bildpunkte
    const farbeBei = (e: number, n: number) => {
      for (const t of teile) {
        const q = t.rahmen
        if (e < q.e0 || e > q.e0 + q.b || n > q.n1 || n < q.n1 - q.h) continue
        const x = Math.round(((e - q.e0) / q.b) * t.bild.width), y = Math.round(((q.n1 - n) / q.h) * t.bild.height)
        try {
          const d = t.bild.getContext('2d')!.getImageData(Math.max(0, x - 3), Math.max(0, y - 3), 7, 7).data
          let rr = 0, gg = 0, bb = 0, z = 0
          for (let i = 0; i < d.length; i += 4) { rr += d[i]; gg += d[i + 1]; bb += d[i + 2]; z++ }
          return new THREE.Color().setRGB(rr / z / 255, gg / z / 255, bb / z / 255, THREE.SRGBColorSpace)
        } catch { return null }
      }
      return null
    }
    // dunkler als das Wasser: ein Anteil seiner Helligkeit, etwas satter; ein Fluss ist im Luftbild oft schmaler als ein Bildpunkt und zeigt das Ufer,
    // darum gilt für ihn der Farbton des ersten Sees im Modell oder, ohne See, ein Blaugrün
    let seeTon: { h: number; s: number; l: number } | null = null
    const tinte = (c: THREE.Color | null, fluss: boolean) => {
      const hsl = { h: 0.55, s: 0.35, l: 0.3 }
      if (c && !fluss) c.getHSL(hsl, THREE.SRGBColorSpace)
      if (fluss && seeTon) { hsl.h = seeTon.h; hsl.s = seeTon.s; hsl.l = seeTon.l }
      if (hsl.s < 0.12) hsl.s = 0.25
      if (!fluss && !seeTon) seeTon = { ...hsl }
      // ein dunkler See (Michael, 2026-11-08, Zugersee: «Kann bei einem so dunkeln See der Name etwas heller als der See sein?»): heller statt dunkler
      const hell = hsl.l < GEWAESSER_DUNKEL
      const l = hell ? Math.min(0.85, hsl.l + GEWAESSER_HELLER) : Math.max(0.05, hsl.l * GEWAESSER_HELL)
      return { farbe: new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * GEWAESSER_SATT), l, THREE.SRGBColorSpace).getStyle(THREE.SRGBColorSpace), hell }
    }
    const inRing = (ring: Array<[number, number]>, pe: number, pn: number) => {
      let innen = false
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [ae, an] = ring[i], [ce, cn] = ring[j]
        if ((an > pn) !== (cn > pn) && pe < ((ce - ae) * (pn - an)) / (cn - an) + ae) innen = !innen
      }
      return innen
    }
    const zumUfer = (ring: Array<[number, number]>, pe: number, pn: number) => {
      let m = Infinity
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [ae, an] = ring[j], [ce, cn] = ring[i], de = ce - ae, dn = cn - an, l2 = de * de + dn * dn
        const t = l2 ? Math.max(0, Math.min(1, ((pe - ae) * de + (pn - an) * dn) / l2)) : 0
        m = Math.min(m, Math.hypot(pe - ae - t * de, pn - an - t * dn))
      }
      return Math.min(m, pe - e0, e1 - pe, pn - n0, n1 - pn)
    }
    type Name = { name: string; e: number; n: number; z: number; sp: THREE.Sprite; rang: number; ring?: Array<[number, number]>; inseln?: Array<Array<[number, number]>>; linie?: Array<[number, number]>; hoehen?: number[]; kasten?: [number, number, number, number] }
    const namen: Name[] = []
    const gruppe = new THREE.Group()
    gruppe.name = 'gewaesser'
    const weg: Array<{ dispose: () => void }> = []
    const sprite = (text: string, { farbe, hell }: { farbe: string; hell: boolean }, rand = false) => {
      const c = document.createElement('canvas'), x = c.getContext('2d')!
      const px = 26, schrift = `italic normal ${px}px Helvetica, system-ui, sans-serif`
      x.font = schrift
      c.width = Math.ceil(x.measureText(text).width) + 12; c.height = px + 14
      x.font = schrift
      // Flüsse mit feinem hellem Rand: ein Fluss ist schmaler als der Name, die dunkle Schrift läge sonst halb auf dem Ufer, halb auf
      // dunklem Wasser (Zihlkanal; Breite und Deckkraft gewählt)
      if (rand) { x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = hell ? 'rgba(0, 0, 0, 0.45)' : 'rgba(255, 255, 255, 0.55)'; x.strokeText(text, 6, px + 1) }
      x.fillStyle = farbe; x.fillText(text, 6, px + 1)
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
      const mat = new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: !!k.inBrille(), toneMapped: false })
      weg.push(t, mat)
      const sp = new THREE.Sprite(mat)
      sp.userData = { art: 'gewaesser', b: c.width * 0.00085, h: c.height * 0.00085, verhaeltnis: c.width / c.height }
      sp.scale.set(sp.userData.b, sp.userData.h, 1)
      sp.visible = false
      sp.renderOrder = 3
      return sp
    }
    // Seen: je Name die grösste Fläche, die ins Modell reicht; der Name an der Stelle im Modell, die am weitesten vom Ufer liegt
    const seen = new Map<string, { ring: Array<[number, number]>; inseln: Array<Array<[number, number]>>; flaeche: number }>()
    for (const x of zusatz.seen.seen) {
      if (!x.name || x.name === 'N_P' || !x.ringe.length) continue
      const ring = zug(x.ringe[0])
      if (!ring.some(([pe, pn]) => drin(pe, pn)) && !inRing(ring, (e0 + e1) / 2, (n0 + n1) / 2)) continue
      let fl = 0
      ring.forEach(([a, c], i) => { const [a2, c2] = ring[(i + 1) % ring.length]; fl += a * c2 - a2 * c })
      fl = Math.abs(fl) / 2
      const alt = seen.get(x.name)
      if (!alt || alt.flaeche < fl) seen.set(x.name, { ring, inseln: x.ringe.slice(1).map(zug), flaeche: fl })
    }
    for (const [name, v] of [...seen.entries()].sort((a, c) => c[1].flaeche - a[1].flaeche).slice(0, GEWAESSER_SEEN_HOECHSTENS)) {
      const re = v.ring.map((q) => q[0]), rn = v.ring.map((q) => q[1])
      const be0 = Math.max(e0, Math.min(...re)), be1 = Math.min(e1, Math.max(...re)), bn0 = Math.max(n0, Math.min(...rn)), bn1 = Math.min(n1, Math.max(...rn))
      let e = NaN, n = NaN, tief = 0
      for (let a = 0; a <= 24; a++) for (let c = 0; c <= 24; c++) {
        const pe = be0 + (a / 24) * (be1 - be0), pn = bn0 + (c / 24) * (bn1 - bn0)
        if (!drin(pe, pn) || !inRing(v.ring, pe, pn) || v.inseln.some((ins) => inRing(ins, pe, pn))) continue
        const d = zumUfer(v.ring, pe, pn)
        if (d > tief) { tief = d; e = pe; n = pn }
      }
      if (!Number.isFinite(e)) continue
      const z = bestandHoehe(b, e, n)
      const sp = sprite(name, tinte(farbeBei(e, n), false))
      sp.position.set((e - cE) / 1000, z / 1000, -(n - cN) / 1000)
      gruppe.add(sp)
      namen.push({ name, e, n, z, sp, rang: v.flaeche, ring: v.ring, inseln: v.inseln, kasten: [Math.min(...re), Math.max(...re), Math.min(...rn), Math.max(...rn)] })
    }
    // Flüsse nur in den Feldern von 4 km und 1 km: je Name das längste Stück im Modell, wo der Name steht, entscheidet die Prüfung
    if (stufe === 'ort' || stufe === 'nah') {
      const fluesse = new Map<string, Array<[number, number]>>()
      for (const f of zusatz.fluesse ?? []) {
        if (!f.name || seen.has(f.name)) continue
        let stueck: Array<[number, number]> = []
        const fertig = () => {
          const l = (q: Array<[number, number]>) => q.reduce((s2, p, i) => s2 + (i ? Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) : 0), 0)
          const alt = fluesse.get(f.name!)
          if (stueck.length > 1 && (!alt || l(alt) < l(stueck))) fluesse.set(f.name!, stueck)
          stueck = []
        }
        for (const q of zug(f)) { if (drin(q[0], q[1])) stueck.push(q); else fertig() }
        fertig()
      }
      const laenge = (q: Array<[number, number]>) => q.reduce((s2, p, i) => s2 + (i ? Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) : 0), 0)
      for (const [name, linie] of [...fluesse.entries()].sort((a, c) => laenge(c[1]) - laenge(a[1])).slice(0, GEWAESSER_FLUESSE_HOECHSTENS)) {
        // dichter, damit die Linie im Bild auch bei langen Stücken nah am Namen Punkte hat
        const dicht: Array<[number, number]> = []
        for (let i = 1; i < linie.length; i++) {
          const [ae, an] = linie[i - 1], [ce, cn] = linie[i], st = Math.max(1, Math.ceil(Math.hypot(ce - ae, cn - an) / (weite / 200)))
          for (let s2 = 0; s2 < st; s2++) dicht.push([ae + (s2 / st) * (ce - ae), an + (s2 / st) * (cn - an)])
        }
        dicht.push(linie[linie.length - 1])
        // je Punkt die Höhe des Geländes; wo das Gelände keine Höhe hat (0, ausserhalb der Schweiz), die mittlere der anderen
        // (vorher eine Höhe für die ganze Linie, am Zihlkanal 0 m: der Name stand im Bild weit neben dem Kanal)
        const roh = dicht.map(([pe, pn]) => bestandHoehe(b, pe, pn)), gut = roh.filter((v) => v > 150).sort((a, c) => a - c)
        const median = gut.length ? gut[Math.floor(gut.length / 2)] : 0
        const hoehen = roh.map((v) => (v > 150 ? v : median))
        const [e, n] = dicht[Math.floor(dicht.length / 2)]
        const z = median
        const sp = sprite(name, tinte(null, true), true)
        sp.position.set((e - cE) / 1000, z / 1000, -(n - cN) / 1000)
        gruppe.add(sp)
        namen.push({ name, e, n, z, sp, rang: laenge(linie) / 1e3, linie: dicht, hoehen })
      }
    }
    wurzel.add(gruppe)
    // die Prüfung: für jeden Namen Punkte über seine Fläche im Bild, je ein Strahl von der Kamera auf die Höhe des Wassers; ein See braucht sie alle im See
    // (nicht auf einer Insel, im Modell), ein Fluss sucht die Stelle nahe der Mitte des Bilds, wo er unter dem ganzen Namen durchläuft
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ebene = new THREE.Plane(), treffer = new THREE.Vector3(), mitte = new THREE.Vector3(), vor = new THREE.Vector3(), groesse = new THREE.Vector2()
    const pruefen = () => {
      const cam = k.renderer.xr.isPresenting ? k.renderer.xr.getCamera() : k.kamera
      if (k.renderer.xr.isPresenting) { for (const x of namen) x.sp.visible = !!x.ring; return }
      k.renderer.getSize(groesse)
      const W = groesse.x, H = groesse.y, f = H / (2 * Math.tan((k.kamera.fov * Math.PI) / 360))
      const gezeigt: Array<{ x: number; y: number; w: number; h: number }> = []
      let schilder: Array<[number, number, number, number]> | null = null
      for (const x of [...namen].sort((a, c) => (a.ring ? 0 : 1) - (c.ring ? 0 : 1) || c.rang - a.rang)) {
        x.sp.visible = false
        const w0 = x.sp.userData.b * f, h = x.sp.userData.h * f
        let cx = 0, cy = 0, cos = 1, sin = 0, passt = true
        if (x.linie) {
          // Flüsse (Michael, 2026-11-08, Zihlkanal: «Weisst du warum hier Ziel (Name des Kanals) nicht angezeigt wird?»: der Name stand
          // waagrecht in der Mitte des Stücks im Modell, oft am Rand des Bilds, und passte nur auf einen Fluss, der dort fast waagrecht lief):
          // der Name an der Stelle der Linie, die der Mitte des Bilds am nächsten liegt und wo er Platz hat, gedreht entlang der Sehne über
          // seine Länge, höchstens bis senkrecht, damit er lesbar bleibt; die Linie dazwischen höchstens die Höhe des Namens neben ihr
          gruppe.updateMatrixWorld()
          const bild = x.linie.map(([pe, pn], j) => { const q = new THREE.Vector3((pe - cE) / 1000, x.hoehen![j] / 1000, -(pn - cN) / 1000).applyMatrix4(gruppe.matrixWorld); const v = q.clone().applyMatrix4(cam.matrixWorldInverse); q.project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H, v.z] as [number, number, number] })
          const kand = bild.map((_, i) => i).filter((i) => bild[i][2] < 0 && bild[i][0] > w0 / 2 && bild[i][0] < W - w0 / 2 && bild[i][1] > w0 / 2 && bild[i][1] < H - w0 / 2)
            .sort((i, j) => Math.hypot(bild[i][0] - W / 2, bild[i][1] - H / 2) - Math.hypot(bild[j][0] - W / 2, bild[j][1] - H / 2))
          passt = false
          const versucht: number[] = []
          for (const i of kand) {
            if (versucht.length >= 12) break
            if (versucht.some((j) => Math.hypot(bild[i][0] - bild[j][0], bild[i][1] - bild[j][1]) < w0 / 3)) continue
            versucht.push(i)
            // die Enden: entlang der Linie je die halbe Länge des Namens im Bild
            const ende = (s2: number) => { let j = i, l = 0; while (j + s2 >= 0 && j + s2 < bild.length && l < w0 / 2) { l += Math.hypot(bild[j + s2][0] - bild[j][0], bild[j + s2][1] - bild[j][1]); j += s2 } return l >= w0 / 2 ? j : -1 }
            const i0 = ende(-1), i1 = ende(1)
            if (i0 < 0 || i1 < 0) continue
            let dx = bild[i1][0] - bild[i0][0], dy = bild[i1][1] - bild[i0][1]
            const l = Math.hypot(dx, dy)
            if (l < w0 * 0.8) continue
            dx /= l; dy /= l
            let ok = true
            for (let j = i0; j <= i1 && ok; j++) if (Math.abs((bild[j][0] - bild[i0][0]) * dy - (bild[j][1] - bild[i0][1]) * dx) > h) ok = false
            if (!ok) continue
            if (dx < 0) { dx = -dx; dy = -dy }
            cos = dx; sin = dy
            cx = (bild[i0][0] + bild[i1][0]) / 2; cy = (bild[i0][1] + bild[i1][1]) / 2
            // der Name in der Mitte der Sehne, im Gelände
            ndc.set((cx / W) * 2 - 1, -((cy / H) * 2 - 1))
            ray.setFromCamera(ndc, cam)
            // die Ebene des Wassers in der Welt (das Modell kann verschoben und gedreht sein), der Treffer zurück ins Modell
            ebene.set(new THREE.Vector3(0, 1, 0), 0).applyMatrix4(new THREE.Matrix4().copy(gruppe.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(0, x.hoehen![i] / 1000, 0)))
            if (!ray.ray.intersectPlane(ebene, treffer)) continue
            gruppe.worldToLocal(treffer)
            x.sp.position.set(treffer.x, x.hoehen![i] / 1000, treffer.z)
            ;(x.sp.material as THREE.SpriteMaterial).rotation = -Math.atan2(sin, cos)
            passt = true
            break
          }
          if (!passt) continue
        } else if (x.ring) {
          // Seen (Michael, 2026-11-08, Zugersee: «immer schön optisch eingemittet zum grossen Teil des Sees»): der Name in der Mitte des grössten
          // sichtbaren Teils des Sees im Bild: ein Raster über das Bild, je Feld ein Strahl auf die Höhe des Wassers, ob er den See im Modell
          // trifft; gewählt das Feld, um das der Name am meisten Platz hat (Abstand zum nächsten Feld ohne See und zum Bildrand, gemessen in
          // Breite und Höhe des Namens), so folgt er dem Drehen und Zoomen
          gruppe.updateMatrixWorld()
          ebene.set(new THREE.Vector3(0, 1, 0), 0).applyMatrix4(new THREE.Matrix4().copy(gruppe.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(0, x.z / 1000, 0)))
          const G = GEWAESSER_RASTER, innen: Array<[number, number]> = [], aussen: Array<[number, number]> = []
          // Schilder der Orte und Gipfel sind im Weg (sonst stand «Rotkreuz» über «Zugersee»)
          if (!schilder) {
            schilder = []
            k.wurzel.traverse((o) => {
              if (!(o instanceof THREE.Sprite) || !o.visible || (o.userData.art !== 'orte' && o.userData.art !== 'gipfel')) return
              let sichtbar = true
              for (let q: THREE.Object3D | null = o.parent; q; q = q.parent) if (!q.visible) sichtbar = false
              if (!sichtbar) return
              const q = o.getWorldPosition(new THREE.Vector3())
              if (q.clone().applyMatrix4(cam.matrixWorldInverse).z >= 0) return
              q.project(cam)
              const sx = (q.x + 1) / 2 * W, sy = (1 - q.y) / 2 * H, sw = o.userData.b * f, sh = o.userData.h * f
              schilder!.push([sx - o.center.x * sw - 4, sx + (1 - o.center.x) * sw + 4, sy - (1 - o.center.y) * sh - 4, sy + o.center.y * sh + 4])
            })
          }
          for (let gi = 0; gi < G; gi++) for (let gj = 0; gj < G; gj++) {
            const px = ((gi + 0.5) / G) * W, py = ((gj + 0.5) / G) * H
            if (py > H - GEWAESSER_UNTEN_PX || schilder.some(([x0, x1, y0, y1]) => px > x0 && px < x1 && py > y0 && py < y1)) { aussen.push([px, py]); continue }
            ndc.set((px / W) * 2 - 1, -((py / H) * 2 - 1))
            ray.setFromCamera(ndc, cam)
            let see = false
            if (ray.ray.intersectPlane(ebene, treffer)) {
              gruppe.worldToLocal(treffer)
              const pe = treffer.x * 1000 + cE, pn = -treffer.z * 1000 + cN
              const [b0, b1, b2, b3] = x.kasten!
              see = pe >= b0 && pe <= b1 && pn >= b2 && pn <= b3 && drin(pe, pn) && inRing(x.ring, pe, pn) && !x.inseln!.some((ins) => inRing(ins, pe, pn))
            }
            ;(see ? innen : aussen).push([px, py])
          }
          // je Feld der Platz um den Namen; bei fast gleichem Platz das Feld näher an der Mitte der Seefläche im Bild
          let mx = 0, my = 0
          for (const [px, py] of innen) { mx += px / innen.length; my += py / innen.length }
          let platz = 0, abstand = Infinity
          for (const [px, py] of innen) {
            let d = Math.min(px / w0, (W - px) / w0, py / h, (H - GEWAESSER_UNTEN_PX - py) / h)
            for (const [ax, ay] of aussen) { const q = Math.max(Math.abs(ax - px) / w0, Math.abs(ay - py) / h); if (q < d) { d = q; if (d < platz * 0.97) break } }
            const zm = Math.hypot(px - mx, py - my)
            if (d > platz * 1.03 || (d >= platz * 0.97 && zm < abstand)) { platz = Math.max(platz, d); abstand = zm; cx = px; cy = py }
          }
          // der Name braucht seine halbe Breite und Höhe, dazu etwas Rand gegen das grobe Raster (gewählt)
          if (platz < GEWAESSER_PLATZ) continue
          ndc.set((cx / W) * 2 - 1, -((cy / H) * 2 - 1))
          ray.setFromCamera(ndc, cam)
          if (!ray.ray.intersectPlane(ebene, treffer)) continue
          gruppe.worldToLocal(treffer)
          x.sp.position.set(treffer.x, x.z / 1000, treffer.z)
          x.sp.getWorldPosition(mitte)
        } else {
          x.sp.getWorldPosition(mitte)
          if (vor.copy(mitte).applyMatrix4(cam.matrixWorldInverse).z >= 0) continue
          const p = mitte.clone().project(cam)
          cx = (p.x + 1) / 2 * W; cy = (1 - p.y) / 2 * H
        }
        // die Fläche des Namens im Bild, gedreht
        const w = w0 * Math.abs(cos) + h * Math.abs(sin), hh = w0 * Math.abs(sin) + h * Math.abs(cos)
        if (cx - w / 2 < 0 || cx + w / 2 > W || cy - hh < 0 || cy + hh > H) continue
        if (gezeigt.some((g) => Math.abs(g.x - cx) < (g.w + w) / 2 + 8 && Math.abs(g.y - cy) < (g.h + hh) / 2 + 4)) continue
        if (!passt) continue
        x.sp.visible = true
        gezeigt.push({ x: cx, y: cy, w, h: hh })
      }
    }
    // neu geprüft, wenn die Kamera 0,25 s ruht (wie die Orte), in der Brille alle 0,5 s
    let ruhe = performance.now(), zeit = 0
    const lageVor = new THREE.Vector3(Infinity, 0, 0), drehVor = new THREE.Quaternion()
    const schritt = () => {
      const jetzt = performance.now()
      gruppe.visible = !namenZuNah(b, wurzel, k.kamera, k.renderer.xr.isPresenting)
      if (k.renderer.xr.isPresenting) { if (jetzt - zeit > 500) { zeit = jetzt; pruefen() } return }
      const kam = k.kamera
      if (kam.position.distanceTo(lageVor) > ((wurzel.userData.weiteKm as number) || 1) * 1e-5 || kam.quaternion.angleTo(drehVor) > 1e-5) { lageVor.copy(kam.position); drehVor.copy(kam.quaternion); ruhe = jetzt; return }
      if (ruhe && jetzt - ruhe > 300) { ruhe = 0; pruefen() }
    }
    k.jeBild.push(schritt)
    if (import.meta.env.VITE_S3D_TEST) (window as unknown as { s3dGewaesser: unknown }).s3dGewaesser = () => { pruefen(); return namen.map((x) => [x.name, x.sp.visible]) }
    return () => {
      const i2 = k.jeBild.indexOf(schritt)
      if (i2 >= 0) k.jeBild.splice(i2, 1)
      gruppe.removeFromParent()
      for (const x of weg) x.dispose()
    }
  }, [b, stufe, zusatz])

  // die Sonne: ohne Zeit die feste wie bisher, mit Zeit ihr gerechneter Stand, darunter der Horizont dunkel
  const geraetDunkel = useGeraetDunkel()
  useEffect(() => {
    const k = kern.current
    if (!k) return
    const { sonne, himmelLicht, wurzel, himmel, himmelTag, himmelOben, himmelObenTag, himmelMalen, sterne } = k
    const weiteKm = (wurzel.userData.weiteKm as number) || 1, mitteY = (wurzel.userData.sonnenMitte as number) || 0
    const d = new THREE.Vector3(-0.35, 1.3, 0.9).normalize()
    // nachts der Himmel dunkel mit Sternen (Michael, 2026-10-24): von 3° über dem Horizont bis 12° darunter (nautische Dämmerung)
    // wird er dunkel, die Sterne erscheinen ab 4° darunter und sind ab 12° ganz da; Farben gewählt
    const nacht = stand ? himmelNacht(stand.hoehe) : 0
    const [unten, oben] = stand || !geraetDunkel ? HIMMEL_HELL : HIMMEL_DUNKEL
    himmelTag.set(unten); himmelObenTag.set(oben)
    himmel.copy(himmelTag).lerp(HIMMEL_NACHT, nacht)
    himmelOben.copy(himmelObenTag).lerp(HIMMEL_NACHT_OBEN, nacht)
    himmelMalen()
    const sicht = stand ? sternSicht(stand.hoehe) : 0
    sterne.sicht(sicht)
    if (stand && sicht > 0) sterne.setzen(stand.zeit, stand.la, stand.lo)
    if (!stand) {
      sonne.castShadow = false; sonne.intensity = 1.4; sonne.color.set('#ffffff')
      himmelLicht.intensity = 1.6; himmelLicht.color.set('#ffffff')
    } else {
      // x nach Osten, z nach Süden, y hinauf
      const h = stand.hoehe * Math.PI / 180, a = stand.richtung * Math.PI / 180
      d.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h))
      const tag = Math.max(0, Math.min(1, stand.hoehe / 6))
      sonne.castShadow = stand.hoehe > 0
      sonne.intensity = 2.6 * tag
      // tief am Himmel wärmer; eine Stimmung, kein gemessenes Licht
      sonne.color.set(stand.hoehe < 10 ? '#ffc58a' : '#fff6e8')
      // das Licht des Himmels: am Tag fast so hell wie ohne Sonne (Michael, 2026-11-01, Müntschemier um 16:14, die Sonne gut 8° hoch: «Es ist
      // heller als 3D land aktuell darstellt»; vorher 0,35 + 0,55 bis 30° Sonnenhöhe, bei tiefer Sonne etwa ein Drittel), von 6° über bis 6°
      // unter dem Horizont auf das Licht der Nacht; gewählt, kein gemessenes Licht
      himmelLicht.intensity = stand.hoehe >= 6 ? 1.3 + 0.3 * Math.min(1, (stand.hoehe - 6) / 30)
        : 0.35 + 0.95 * Math.min(1, Math.max(0, (stand.hoehe + 6) / 12))
      himmelLicht.color.set(stand.hoehe > 0 ? '#ffffff' : '#9fb3d9')
    }
    // die Sonne am Himmel, wo das Licht herkommt (Michael, 2026-11-21: «Wäre es möglich die Sonne zu sehen?»)
    sterne.sonneSetzen(stand ? d : null, stand ? stand.hoehe : -90)
    sonne.position.copy(d.multiplyScalar(weiteKm * 4)).add(new THREE.Vector3(0, mitteY, 0))
    // nur in einer Testfassung: Schatten aus- und einschalten, zum Vergleich
    if (import.meta.env.VITE_S3D_TEST) {
      (window as unknown as { s3dSchatten: unknown }).s3dSchatten = (an: boolean) => {
        sonne.castShadow = an
        k.szene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true })
      }
    }
  }, [stand, b, stufe, geraetDunkel])

  // Höhenlinien und Orte ein- und ausblenden; zu hören ist nur der Klick des Knopfs wie bei Wanderwegen und Gebäuden (Michael,
  // 2026-10-25: «nicht mehr so lange Geräusche. Neu die gleichen wie bei Wanderwege, Gebäude»; vorher ein Rauschen, verlaufTon)
  useEffect(() => {
    const k = kern.current
    if (!k) return
    const neu = { hoehen: scheiben, orte, gipfel }
    for (const n of Object.keys(neu) as Array<keyof typeof neu>) k.verlauf[n].ziel = +neu[n]
  }, [scheiben, orte, gipfel])
  // eine neue Stufe steht in der Brille wieder auf dem Tisch wie am Anfang
  useEffect(() => { kern.current?.anfangSetzen() }, [stufe])
  // immer vier Windhosen im Bild, nach jeder Bewegung neu verteilt, jede mit dem Wind der nächsten Station (Windhose.ts, src/windhosen.ts);
  // in der Brille bleiben sie stehen, 12 % so hoch wie das Modell breit
  const windhosen = useRef<VierWindhosen | null>(null)
  const windOrteRef = useRef(windOrte)
  windOrteRef.current = windOrte
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    const W = k?.wurzel.userData.weiteKm as number | undefined
    if (!k || !lage || !W || !windAn) return
    const teile = [...b.teile.values()]
    const drin = (e: number, n: number) => teile.some((t) => imRaster(t.raster, e, n))
    const vier = vierWindhosenBauen(k.wurzel, k.kamera, (x, z) => {
      const e = lage.cE + x * 1000, n = lage.cN - z * 1000
      return drin(e, n) ? bestandHoehe(b, e, n) / 1000 : null
    }, k.inBrille, (stellen) => windOrteRef.current(stellen.map((p) => ({ e: lage.cE + p.x * 1000, n: lage.cN - p.z * 1000 }))), W * 0.12, kastenUm(b, lage),
    // fest auf den Mitten der vier Viertel des Modells, beim Drehen und Zoomen bleiben sie stehen (Michael, 2026-10-25: «Die Windhosen
    // sollen nicht mitwandern … verteilt auf die vier Viertel jeweils zentriert»)
    (() => {
      const rand = teile.map((t) => t.rahmen)
      const e0 = Math.min(...rand.map((x) => x.e0)), e1 = Math.max(...rand.map((x) => x.e0 + x.b))
      const n0 = Math.min(...rand.map((x) => x.n1 - x.h)), n1 = Math.max(...rand.map((x) => x.n1))
      // links oben, rechts oben, links unten, rechts unten wie die Viertel des Bilds vorher
      return [[0.25, 0.75], [0.75, 0.75], [0.25, 0.25], [0.75, 0.25]].map(([fx, fy]) => {
        const e = e0 + fx * (e1 - e0), n = n0 + fy * (n1 - n0)
        return new THREE.Vector3((e - lage.cE) / 1000, bestandHoehe(b, e, n) / 1000, -(n - lage.cN) / 1000)
      })
    })())
    windhosen.current = vier
    k.jeBild.push(vier.schritt)
    return () => {
      vier.entsorgen(); windhosen.current = null
      const i = k.jeBild.indexOf(vier.schritt); if (i >= 0) k.jeBild.splice(i, 1)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [windAn, b, stufe, zusatz, knoepfe])
  useEffect(() => { windhosen.current?.setzen(windWerte) },
    [windWerte.map((w) => `${w.wind?.kmh}/${w.wind?.boe}/${w.wind?.richtung}/${w.wind?.temperatur}/${w.name}`).join(), windAn, b, stufe, zusatz, knoepfe]) // eslint-disable-line react-hooks/exhaustive-deps
  // Bäume im Wind: das Mittel der vier Windhosen als Stärke und Richtung, wohin er weht (dkl010 nennt, woher er kommt); mit «Bäume» auch ohne «Wetter»
  // die Windhosen holen, an den Mitten der vier Viertel des Modells wie diese
  useEffect(() => {
    let x = 0, z = 0, kmh = 0, zahl = 0, mitBoe = 0
    for (const { wind } of windWerte) {
      if (!wind || typeof wind.kmh !== 'number') continue
      kmh += wind.kmh; zahl++
      mitBoe += typeof wind.boe === 'number' ? (wind.kmh + wind.boe) / 2 : wind.kmh
      if (typeof wind.richtung === 'number') { const a = ((wind.richtung + 180) * Math.PI) / 180; x += Math.sin(a) * wind.kmh; z += -Math.cos(a) * wind.kmh }
    }
    BAUM_WIND.uWind.value = zahl ? Math.min(1, kmh / zahl / BAUM_WIND_VOLL_KMH) : 0
    NIEDER_WIND.staerke = zahl ? Math.min(1, mitBoe / zahl / BAUM_WIND_VOLL_KMH) : 0
    if (Math.hypot(x, z) > 1e-6) BAUM_WIND.uRichtung.value.set(x, z).normalize()
  }, [windWerte.map((w) => `${w.wind?.kmh}/${w.wind?.richtung}`).join()]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!k || !lage || !baeume || windAn || (stufe !== 'ort' && stufe !== 'nah')) return
    const rand = [...b.teile.values()].map((t) => t.rahmen)
    const e0 = Math.min(...rand.map((x) => x.e0)), e1 = Math.max(...rand.map((x) => x.e0 + x.b))
    const n0 = Math.min(...rand.map((x) => x.n1 - x.h)), n1 = Math.max(...rand.map((x) => x.n1))
    windOrteRef.current([[0.25, 0.75], [0.75, 0.75], [0.25, 0.25], [0.75, 0.25]].map(([fx, fy]) => ({ e: e0 + fx * (e1 - e0), n: n0 + fy * (n1 - n0) })))
  }, [baeume, windAn, b, stufe]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = kern.current
    if (!k) return
    const takt = () => { BAUM_WIND.uZeit.value = (performance.now() / 1000) % 10_000; laubTagSetzen() }
    k.jeBild.push(takt)
    return () => { const i = k.jeBild.indexOf(takt); if (i >= 0) k.jeBild.splice(i, 1) }
  }, [])
  // Masten der Fahrleitung (pipeline/build_fahrleitung.py; Michael, 2026-10-30: «Kann man auf den Bahnstrecken auch Masten für die
  // Fahrleitungen setzen?»): in den Feldern von 4 km und 1 km, wo die Strecke laut BAV elektrifiziert ist; die Masten sind erfunden
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!k || !lage || (stufe !== 'ort' && stufe !== 'nah')) return
    let weg = false, netz: THREE.InstancedMesh | null = null, draehte: THREE.LineSegments | null = null
    const geo = fahrleitungsMast(), stoff = new THREE.MeshLambertMaterial({ color: FAHRLEITUNG_FARBE })
    const drahtGeo = new THREE.BufferGeometry(), draht = drahtStoffBauen(), drahtStoff = draht.stoff
    const teile = [...b.teile.values()], rand = teile.map((t) => t.rahmen)
    const e0 = Math.min(...rand.map((x) => x.e0)), e1 = Math.max(...rand.map((x) => x.e0 + x.b))
    const n0 = Math.min(...rand.map((x) => x.n1 - x.h)), n1 = Math.max(...rand.map((x) => x.n1))
    // die Gleisachsen des Felds (data/gleishoehe) für die Drähte über den Gleisen
    const raster: Array<[number, number]> = []
    for (let e = e0; e <= e1 + 4999; e += 5000) for (let n = n0; n <= n1 + 4999; n += 5000) raster.push([Math.min(e, e1), Math.min(n, n1)])
    void Promise.all([mastenLaden(e0, n0, e1, n1).catch(() => null), brueckenLaden(e0, n0, e1, n1).catch(() => []),
                      gleisLaden(raster).catch(() => [])]).then(([ms, bruecken, achsen]) => {
      if (weg || !ms || !ms.e.length) return
      // auf Bahnbrücken steht der Mast auf der Brücke, nicht unten im Gelände: die Höhe der nächsten Gleisachse auf einer Brücke bis
      // MAST_AUF_BRUECKE_M daneben (die Masten stehen 3 m neben dem Gleis, build_fahrleitung.py)
      const zellen = new Map<string, number[]>(), punkte: number[] = []
      for (const br of bruecken) {
        if (br.art !== 0) continue
        for (let i = 0; i < br.e.length; i++) {
          const nach = i + 1 < br.e.length ? Math.max(1, Math.ceil(Math.hypot(br.e[i + 1] - br.e[i], br.n[i + 1] - br.n[i]) / 5)) : 1
          for (let j = 0; j < nach; j++) {
            const t = j / nach, e = br.e[i] + t * ((br.e[i + 1] ?? br.e[i]) - br.e[i]), nn = br.n[i] + t * ((br.n[i + 1] ?? br.n[i]) - br.n[i])
            const h = br.h[i] + t * ((br.h[i + 1] ?? br.h[i]) - br.h[i]), key = `${Math.floor(e / 20)}_${Math.floor(nn / 20)}`
            const l = zellen.get(key) ?? []
            l.push(punkte.length); zellen.set(key, l); punkte.push(e, nn, h)
          }
        }
      }
      const aufBruecke = (e: number, nn: number) => {
        let best = MAST_AUF_BRUECKE_M, h: number | null = null
        for (let qe = Math.floor(e / 20) - 1; qe <= Math.floor(e / 20) + 1; qe++)
          for (let qn = Math.floor(nn / 20) - 1; qn <= Math.floor(nn / 20) + 1; qn++)
            for (const k2 of zellen.get(`${qe}_${qn}`) ?? []) {
              const d = Math.hypot(punkte[k2] - e, punkte[k2 + 1] - nn)
              if (d < best) { best = d; h = punkte[k2 + 2] }
            }
        return h
      }
      const n = new THREE.InstancedMesh(geo, stoff, ms.e.length)
      n.castShadow = true; n.frustumCulled = false
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sk = new THREE.Vector3(0.001, 0.001, 0.001), oben = new THREE.Vector3(0, 1, 0)
      let zahl = 0
      for (let i = 0; i < ms.e.length; i++) {
        const boden = bestandHoehe(b, ms.e[i], ms.n[i]), hb = aufBruecke(ms.e[i], ms.n[i])
        const h = hb !== null && hb - BRUECKE_GLEIS_UNTER_M > boden ? hb - BRUECKE_GLEIS_UNTER_M : boden
        if (!Number.isFinite(h)) continue
        v.set((ms.e[i] - lage.cE) / 1000, h / 1000, -(ms.n[i] - lage.cN) / 1000)
        q.setFromAxisAngle(oben, ms.winkel[i])
        n.setMatrixAt(zahl++, m.compose(v, q, sk))
      }
      n.count = zahl
      netz = n
      k.wurzel.add(n)
      // Fahrdraht und Tragseil über den Gleisachsen, wo Masten stehen (fahrleitungsDraehte in Fahrleitung.ts), am Rand des Modells abgeschnitten
      const imFeld = (e: number, nn: number) => e >= e0 && e <= e1 && nn >= n0 && nn <= n1
      const roh = fahrleitungsDraehte(achsen.filter((a) => Array.from(a.e).some((e, i) => imFeld(e, a.n[i]))), ms.e, ms.n, imFeld)
      if (roh.length) {
        const pos = new Float32Array(roh.length)
        for (let i = 0; i < roh.length; i += 3) { pos[i] = (roh[i] - lage.cE) / 1000; pos[i + 1] = roh[i + 2] / 1000; pos[i + 2] = -(roh[i + 1] - lage.cN) / 1000 }
        drahtGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
        draehte = draht.linien(drahtGeo)
        k.wurzel.add(draehte)
      }
    })
    return () => {
      weg = true
      if (netz) { k.wurzel.remove(netz); netz.dispose() }
      if (draehte) k.wurzel.remove(draehte)
      geo.dispose(); stoff.dispose(); drahtGeo.dispose(); drahtStoff.dispose()
    }
  }, [b, stufe, knoepfe])
  /** so viel höher als laut Daten stehen die Perrons (Michael, 2026-11-06, Interlaken, Luzern: «die Perron teilweise mit dem Untergrund etwas
   *  überdeckt … um ca 50cm höher stellen»): das Gelände (swissALTI3D, im Modell auf 5 bis 10 m gemittelt) liegt neben den Gleisen oft höher als
   *  die Gleisachse laut swissTLM3D; gewählt */
  const PERRON_HOEHER_M = 0.5
  // Perrons (komponenten/Perrons.ts, pipeline/build_perrons3d.py; Michael, 2026-11-05: «An beiden Orten bitte, Perrons bauen»): in den Feldern
  // von 4 km und 1 km, die Kanten und ihre Höhe laut SBB, auf der Höhe der Gleise laut swissTLM3D; Perrons am Rand des Modells fallen weg
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!k || !lage || (stufe !== 'ort' && stufe !== 'nah')) return
    let weg = false, netz: THREE.Mesh | null = null
    const rand = [...b.teile.values()].map((t) => t.rahmen)
    const e0 = Math.min(...rand.map((x) => x.e0)), e1 = Math.max(...rand.map((x) => x.e0 + x.b))
    const n0 = Math.min(...rand.map((x) => x.n1 - x.h)), n1 = Math.max(...rand.map((x) => x.n1))
    const innen = (e: number, n: number) => rand.some((x) => e >= x.e0 && e <= x.e0 + x.b && n <= x.n1 && n >= x.n1 - x.h)
    void perronsIn(e0, n0, e1, n1).catch(() => []).then((liste) => {
      if (weg || !liste.length) return
      netz = perronNetz(liste, (e, n, h) => new THREE.Vector3((e - lage.cE) / 1000, h / 1000, -(n - lage.cN) / 1000), () => PERRON_HOEHER_M, innen)
      if (netz) k.wurzel.add(netz)
    })
    return () => {
      weg = true
      if (netz) { k.wurzel.remove(netz); netz.geometry.dispose(); (netz.material as THREE.Material).dispose() }
    }
  }, [b, stufe])
  // Brücken (pipeline/build_bruecken3d.py; Michael, 2026-10-30: «Kannst du die Brücken, hier Lorraineviadukt bauen? … Ebenso grössere
  // Autobrücken oder die Brücken an der Aare um Bern herum bauen»): in den Feldern von 4 km und 1 km je Stück der Bahn, Strassen und Wege
  // auf Brücken laut swissTLM3D eine Platte unter der Achse, auf ihrer Höhe, ohne Pfeiler; gezeichnet wie im Führerstand (komponenten/
  // Bruecken.ts; Michael, 2026-10-30: «die beiden evtl zu koppeln … ZB die Brücken»): Bahnbrücken mit Schotter zwischen Randbalken, so breit
  // wie alle ihre Gleise (gleisPlatten), Strassen und Wege als Trog mit Brüstungen, Beton mit Körnung; Breite (wo die Klasse keine nennt),
  // Querschnitt und Aussehen gewählt
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!k || !lage || (stufe !== 'ort' && stufe !== 'nah')) return
    let weg = false
    const gruppe = new THREE.Group()
    gruppe.name = 'bruecken'
    const material = brueckenMaterialien()
    const teile = [...b.teile.values()], rand = teile.map((t) => t.rahmen)
    const e0 = Math.min(...rand.map((x) => x.e0)), e1 = Math.max(...rand.map((x) => x.e0 + x.b))
    const n0 = Math.min(...rand.map((x) => x.n1 - x.h)), n1 = Math.max(...rand.map((x) => x.n1))
    void brueckenLaden(e0, n0, e1, n1).catch(() => []).then((liste) => {
      if (weg || !liste.length) return
      const X = (e: number) => (e - lage.cE) / 1000, Y = (z: number) => z / 1000, Z = (n: number) => -(n - lage.cN) / 1000
      // am Rand des Modells abschneiden: die Achse alle 5 m, nur die Läufe von Punkten im Modell (ein Stück ist oft länger als das Feld)
      type Lauf = BrueckenStueck & { art: number; breite: number | null; klasse: string | null }
      const stuecke: Lauf[] = []
      for (const br of liste) {
        let lauf: Lauf | null = null
        for (let i = 0; i + 1 < br.e.length; i++) {
          const l = Math.hypot(br.e[i + 1] - br.e[i], br.n[i + 1] - br.n[i]), schritte = Math.max(1, Math.ceil(l / 5))
          for (let j = i === 0 ? 0 : 1; j <= schritte; j++) {
            const t = j / schritte, e = br.e[i] + t * (br.e[i + 1] - br.e[i]), n = br.n[i] + t * (br.n[i + 1] - br.n[i])
            if (e < e0 || e > e1 || n < n0 || n > n1) { lauf = null; continue }
            if (!lauf) { lauf = { art: br.art, breite: br.breite, klasse: br.klasse, spuren: br.spuren, e: [], n: [], h: [] }; stuecke.push(lauf) }
            lauf.e.push(e); lauf.n.push(n); lauf.h.push(br.h[i] + t * (br.h[i + 1] - br.h[i]))
          }
        }
      }
      // Strassen und Wege nahtlos: an beiden Enden auf dem gezeichneten Gelände (brueckeAnschliessen in Bruecken.ts; Michael, 2026-11-10: «diese
      // nahtlos machen sonst springen die Autos»), die Autos rechnen ihre Höhe auf Brücken gleich
      // nur an echten Enden: nicht wo ein anderes Brückenstück der Strasse anschliesst (ein Viadukt in mehreren Stücken) und nicht am Rand des Modells
      const endeSchl = (e: number, n: number) => `${Math.round(e)}_${Math.round(n)}`
      const enden = new Map<string, number>()
      for (const br of liste) if (br.art !== 0) for (const i of [0, br.e.length - 1]) { const k = endeSchl(br.e[i], br.n[i]); enden.set(k, (enden.get(k) ?? 0) + 1) }
      for (const s of stuecke) if (s.art !== 0) brueckeAnschliessen(s.e, s.n, s.h, (e, n) => (enden.get(endeSchl(e, n)) === 1 ? bestandHoehe(b, e, n) : NaN))
      // die Autos fahren auf der gezeichneten Fahrbahn (Michael, 2026-11-10: «Autos fahren nicht sauber auf den Brücken»); die Höhe laut
      // swissTLM3D am Auto wählt die Brücke, wo zwei übereinander liegen
      deckRef.current = deckSuche(stuecke.filter((s) => s.art !== 0).map((s) => ({ e: s.e, n: s.n, h: s.h, halb: strassenHalbe(s.breite, s.klasse, s.art === 2) })))
      // der Belag in der Farbe der Strasse an beiden Enden im Luftbild (Michael, 2026-11-10: «Bei den Brücken: kannst du diese gleich wie die Strasse
      // einfärben, generell überall?»): je Ende 6 bis 30 m über die Brücke hinaus, quer bis ein Drittel der halben Breite, der Median je Farbe;
      // gelesen vor der Retusche, ohne Treffer der gemalte Belag (gewählt)
      const bildDaten = new Map<HTMLCanvasElement, ImageData | null>()
      const pixel = (e: number, n: number): [number, number, number] | null => {
        for (const t of teile) {
          const r = t.rahmen
          if (e < r.e0 || e >= r.e0 + r.b || n > r.n1 || n <= r.n1 - r.h) continue
          let d = bildDaten.get(t.bild)
          if (d === undefined) {
            try { d = t.bild.getContext('2d', { willReadFrequently: true })?.getImageData(0, 0, t.bild.width, t.bild.height) ?? null } catch { d = null }
            bildDaten.set(t.bild, d)
          }
          if (!d) return null
          const px = d.width / r.b, x = Math.floor((e - r.e0) * px), y = Math.floor((r.n1 - n) * px), o = (y * d.width + x) * 4
          return [d.data[o], d.data[o + 1], d.data[o + 2]]
        }
        return null
      }
      const strassenFarbe = (st: BrueckenStueck, halb: number): [number, number, number] | null => {
        const z = st.e.length
        if (z < 2) return null
        const r: number[] = [], g: number[] = [], bl: number[] = []
        for (const [i, j] of [[0, 1], [z - 1, z - 2]]) {
          const de = st.e[i] - st.e[j], dn = st.n[i] - st.n[j], l = Math.hypot(de, dn) || 1, ue = de / l, un = dn / l
          for (let d = 6; d <= 30; d += 3) for (const q of [-halb / 3, 0, halb / 3]) {
            const p = pixel(st.e[i] + ue * d - un * q, st.n[i] + un * d + ue * q)
            if (p) { r.push(p[0]); g.push(p[1]); bl.push(p[2]) }
          }
        }
        if (r.length < 6) return null
        const med = (a: number[]) => a.sort((u, v) => u - v)[a.length >> 1]
        return [med(r), med(g), med(bl)]
      }
      const zeichnen = (st: BrueckenStueck, z0: number, quer: ReturnType<typeof bahnQuerschnitt>, belag?: [number, number, number]) => {
        const z = st.e.length
        if (z < 2) return
        let lang = 0
        const stellen: QuerStelle[] = []
        for (let i = 0; i < z; i++) {
          const a = Math.max(0, i - 1), c = Math.min(z - 1, i + 1)
          const de = st.e[c] - st.e[a], dn = st.n[c] - st.n[a], l = Math.hypot(de, dn) || 1
          if (i) lang += Math.hypot(st.e[i] - st.e[i - 1], st.n[i] - st.n[i - 1])
          stellen.push({ e: st.e[i], n: st.n[i], qe: -dn / l, qn: de / l, z: st.h[i] + z0, s: lang, quer, belag })
        }
        for (const m of querschnittNetzeBauen(stellen, X, Y, Z, material)) { m.castShadow = true; m.receiveShadow = true; gruppe.add(m) }
      }
      // unter jeder gezeichneten Brücke das Luftbild retuschiert wie im Führerstand (Bruecken.ts, retuschieren; Michael, 2026-11-08, Bern:
      // «bei Brücken … darunter auf der Oberfläche einfach noch die Brücke als zweite Texturierung … inhaltsbasiert aufzufüllen, wie bei Photoshop»)
      const streifen: Streifen[] = [], kandidaten: Kandidat[] = []
      const streifenVon = (st: BrueckenStueck, lo: number, hi: number) =>
        streifen.push({ p: st.e.map((e, i) => [e, st.n[i]] as [number, number]), lo: st.e.map(() => lo), hi: st.e.map(() => hi) })
      // Gleise: eine Platte unter allen parallelen Gleisen, der Schotter BRUECKE_GLEIS_UNTER_M unter der Achse
      for (const p of gleisPlatten(stuecke.filter((s) => s.art === 0))) {
        zeichnen(p.stueck, 0, bahnQuerschnitt(p.lo, p.hi, -BRUECKE_GLEIS_UNTER_M, BRUECKE_DICKE_M))
        streifenVon(p.stueck, p.lo - RETUSCHE_GLEIS_PLUS_M, p.hi + RETUSCHE_GLEIS_PLUS_M)
        kandidaten.push({ e: p.stueck.e, n: p.stueck.n, h: p.stueck.h.map((z) => z - BRUECKE_GLEIS_UNTER_M - BRUECKE_DICKE_M), lo: p.lo, hi: p.hi, bahn: true })
      }
      // Strassen und Wege: der Belag knapp unter der Achse
      for (const s of stuecke) {
        if (s.art === 0) continue
        const halb = strassenHalbe(s.breite, s.klasse, s.art === 2)
        const farbe = strassenFarbe(s, halb)
        zeichnen(s, -0.1, strassenQuerschnitt(halb), farbe ? belagFaktor(farbe) : undefined)
        streifenVon(s, -(halb * RETUSCHE_STRASSE_MAL + RETUSCHE_STRASSE_PLUS_M), halb * RETUSCHE_STRASSE_MAL + RETUSCHE_STRASSE_PLUS_M)
        kandidaten.push({ e: s.e, n: s.n, h: s.h.map((z) => z - 1.1), lo: -halb, hi: halb, bahn: false })
      }
      let neuRetuschiert = false
      for (const t of teile) {
        const r = t.rahmen, c = t.bild
        const hier = streifen.filter((st) => st.p.some(([e, n]) => e > r.e0 - 50 && e < r.e0 + r.b + 50 && n < r.n1 + 50 && n > r.n1 - r.h - 50))
        const ctx = hier.length ? c.getContext('2d', { willReadFrequently: true }) : null
        if (!ctx || (import.meta.env.VITE_S3D_TEST && (window as unknown as { s3dOhneRetusche?: boolean }).s3dOhneRetusche)) continue
        t.retusche = retuschieren(ctx, c.width, c.height, r.e0, r.n1, c.width / r.b, hier)
        if (t.retusche.length) neuRetuschiert = true
        k.wurzel.traverse((o) => {
          const m = (o as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined
          if (m && !Array.isArray(m) && m.map?.image === c) m.map.needsUpdate = true
        })
      }
      if (neuRetuschiert) setRetuschen((x) => x + 1)
      if (gruppe.children.length) k.wurzel.add(gruppe)
      // die Bauart laut Wikidata (data/brueckenart.json, komponenten/Bauart.ts): Bogen unter der Fahrbahn oder Fachwerk darüber, gezeichnet
      void holen<{ bruecken: BrueckenArtEintrag[] }>('data/brueckenart.json').catch(() => null).then((ba) => {
        if (weg || !ba) return
        const hier = ba.bruecken.filter((x) => x.e > e0 - 300 && x.e < e1 + 300 && x.n > n0 - 300 && x.n < n1 + 300)
        for (const z of zuordnen(hier, kandidaten)) {
          for (const m of bauartNetze(z.achse, z.bauart, z.stoff, (e, n) => bestandHoehe(b, e, n), X, Y, Z)) { m.name = `bauart ${z.name ?? ''}`; gruppe.add(m) }
        }
        if (gruppe.children.length && !gruppe.parent) k.wurzel.add(gruppe)
      })
    })
    return () => {
      weg = true
      deckRef.current = null
      gruppe.removeFromParent()
      for (const c of gruppe.children) { (c as THREE.Mesh).geometry.dispose(); if (c.name.startsWith('bauart')) ((c as THREE.Mesh).material as THREE.Material).dispose() }
      for (const m of material.values()) m.dispose()
    }
  }, [b, stufe, knoepfe])
  // Strassen- und Bahnhofslicht bei Nacht (pipeline/build_strassenlicht.py; Michael, 2026-10-29: «Irgendwie fehlt schon noch eine
  // Straßen- und allgemeine Bahnhofbeleuchtung. Kannst du das nicht erfinden und einbauen?»): je Lampe ein Lichtfleck auf dem Boden, warm auf
  // Strassen, kühler und grösser an Bahnhöfen; nur mit «Gebäude» (Michael, 2026-10-29: «Strassen und Bahnhofbeleuchtung nur aktivieren wenn
  // Gebäude eingeschaltet sind»), dazu je Lampe ein Mast, auch am Tag
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    // im Feld von 16 km ohne Gebäude, nur die Lichtflecken (LICHT_FERN)
    if (!k || !lage || (!gebaeude && stufe !== 'region') || grob(stufe)) return
    let weg = false
    let lampen: Strassenlampen | null = null
    const teile = [...b.teile.values()]
    const rand = teile.map((t) => t.rahmen)
    const e0 = Math.min(...rand.map((x) => x.e0)), e1 = Math.max(...rand.map((x) => x.e0 + x.b))
    const n0 = Math.min(...rand.map((x) => x.n1 - x.h)), n1 = Math.max(...rand.map((x) => x.n1))
    void Promise.all([strassenlichtLaden(e0, n0, e1, n1).catch(() => null), deckenIn(e0, n0, e1, n1)]).then(([roh, decken]) => {
      // keine Lampe unter einer Decke über den Gleisen, sie stach durch das Dach (Michael, 2026-11-05, Bern: «als würden Straßenlampen durch die Decke dringen»)
      let l = roh
      if (l && decken.length) {
        const bleibt: number[] = []
        for (let i = 0; i < l.e.length; i++) if (!unterDecke(decken, l.e[i], l.n[i])) bleibt.push(i)
        l = { e: Float64Array.from(bleibt, (i) => roh!.e[i]), n: Float64Array.from(bleibt, (i) => roh!.n[i]), art: Uint8Array.from(bleibt, (i) => roh!.art[i]) }
      }
      if (weg || !l || !l.e.length) return
      lampen = lampenBauen(l, (e, n) => bestandHoehe(b, e, n), (e) => (e - lage.cE) / 1000, (h) => h / 1000, (n) => -(n - lage.cN) / 1000, undefined,
        stufe === 'region' ? LICHT_FERN : undefined)
      lampen.licht.name = 'strassenlicht'
      if (import.meta.env.VITE_S3D_TEST) (window as unknown as { s3dLampen: unknown }).s3dLampen = { stufe, roh: roh?.e.length, n: lampen.licht.count }
      k.wurzel.add(lampen.licht, lampen.masten, lampen.koepfe)
    })
    const schritt = () => { lampen?.nacht(fensterNacht.value) }
    k.jeBild.push(schritt)
    return () => {
      weg = true
      const i = k.jeBild.indexOf(schritt); if (i >= 0) k.jeBild.splice(i, 1)
      lampen?.weg()
    }
  }, [b, stufe, gebaeude, knoepfe])
  // Decken über Gleisen (pipeline/build_decken.py; Michael, 2026-11-05, Bern: «Bitte setze diese Textur auf die Decke oberhalb … Unterhalb,
  // dort wo die Perrons sind, verwendest du einfach eine anthrazitfarbene Textur»): nur mit «Gebäude», sonst gibt es keine Decke
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!k || !lage || !gebaeude || (stufe !== 'ort' && stufe !== 'nah')) return
    let weg = false
    const zurueck: Array<() => void> = [], netze: THREE.Mesh[] = []
    const teile = [...b.teile.values()]
    const rand = teile.map((t) => t.rahmen)
    const e0 = Math.min(...rand.map((x) => x.e0)), e1 = Math.max(...rand.map((x) => x.e0 + x.b))
    const n0 = Math.min(...rand.map((x) => x.n1 - x.h)), n1 = Math.max(...rand.map((x) => x.n1))
    void deckenIn(e0, n0, e1, n1).then((decken) => {
      if (weg || !decken.length) return
      const boeden = k.wurzel.getObjectByName('boeden')
      for (const o of boeden?.children ?? []) {
        const map = ((o as THREE.Mesh).material as THREE.MeshLambertMaterial).map
        const t = teile.find((x) => x.bild === map?.image)
        if (!map || !t) continue
        const { netz, zurueck: z } = deckeAufBild(decken, t.bild, t.rahmen, (e, n, h) => new THREE.Vector3((e - lage.cE) / 1000, h / 1000, -(n - lage.cN) / 1000))
        map.needsUpdate = true
        zurueck.push(() => { z(); map.needsUpdate = true })
        if (netz) { k.wurzel.add(netz); netze.push(netz) }
      }
    })
    return () => {
      weg = true
      for (const z of zurueck) z()
      for (const n of netze) { n.removeFromParent(); n.geometry.dispose(); (n.material as THREE.Material).dispose() }
    }
  }, [b, stufe, gebaeude, knoepfe])
  // Züge laut Fahrplan (src/zuege3d.ts), ab der Stufe 16 km: jede Fahrt dort, wo sie jetzt laut Fahrplan ist,
  // wie der Zug der Modellbahn auf dem Gelände in Fahrtrichtung
  const [zugZeile, setZugZeile] = useState<string | null>(null)
  /** zum gewählten Zug der Bahnhof, an dem er steht oder als Nächstes hält, mit seiner Seite auf taktland.ch (Perrons, Gleise, Sektoren;
   *  Michael, 2026-10-26: «Gleis mit Link»), nur wenn Taktland eine Seite für ihn hat */
  const [, setZugLink] = useState<{ name: string; url: string } | null>(null)
  // im Führerstand von Taktland mitfahren, vom jetzigen oder letzten Halt bis zum Ziel des Zugs (Michael, 2026-10-30: «Man sollte auf Mitfahren
  // klicken/tippen können sodass man gleich im Führerstand mitfährt. So landet man bei Taktland»); eine Probefahrt auf dem Weg im Netz, kein Fahrplan
  const [mitfahren, setMitfahren] = useState<{ name: string; url: string } | null>(null)
  // der Knopf im Schild öffnet den Führerstand wie früher der Link oben im Bild (merkt vorher den Zug für die Rückkehr)
  const fuehrerstandRef = useRef<() => void>(() => {})
  fuehrerstandRef.current = () => {
    if (!mitfahren) return
    const z = AUF_3DLAND ? null : zugBlickRef.current?.()
    if (z) vorFuehrerstand?.(z)
    if (AUF_3DLAND) window.open(mitfahren.url, '_blank', 'noopener'); else window.location.assign(mitfahren.url)
  }
  // der gewählte Zug und wo die Kamera zu ihm steht (im Raum des Modells), für die Rückkehr aus dem Führerstand
  const zugBlickRef = useRef<(() => Pick<Rueckkehr, 'fahrt' | 'versatz'> | null) | null>(null)
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    const W = k?.wurzel.userData.weiteKm as number | undefined
    if (!k || !lage || !W || !zuege || zugFern(stufe)) { setZugZeile(null); setZugLink(null); return }
    let weg = false
    const gruppe = new THREE.Group()
    gruppe.name = 'zuege'
    gruppe.userData.bleibt = true
    k.wurzel.add(gruppe)
    // ein Zug ZUG_LAENGE_KM lang, in der Region etwas länger, damit man ihn sieht; die Form wie in der Modellbahn von Taktland
    // (ZugForm.ts; Michael, 2026-10-26: «das Design der Züge von Taktland übernehmen»): Lok, vier Wagen, Steuerwagen, in ihren
    // Verhältnissen verkleinert (Masse in keiner Quelle)
    const laenge = Math.max(ZUG_LAENGE_KM, W * 0.015 * ZUG_LAENGER)
    const ganzM = ZUG_LOK_M + ZUG_WAGEN * (ZUG_WAGEN_M + ZUG_LUECKE_M), mass = laenge / (ganzM / 1000), hoehe = ZUG_HOEHE * mass
    const formen = zugFormen()
    const stoff = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
    // die Innenbeleuchtung: die Fenster (Attribut leuchte) leuchtet mit der Nacht der Gebäude
    stoff.onBeforeCompile = (sh) => {
      sh.uniforms.zugNacht = fensterNacht
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float leuchte;\nvarying float vLeuchte;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeuchte = leuchte;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float zugNacht;\nvarying float vLeuchte;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += vLeuchte * zugNacht * ${ZUG_INNEN_HELL.toFixed(3)} * vec3(${new THREE.Color(ZUG_INNEN_FARBE).toArray().map((x) => x.toFixed(3)).join(', ')});`)
    }
    randSchnitt(stoff, b, lage)
    // die Stirnlichter: je Zug ein Lichtkegel vor der Lok auf dem Boden
    const stirnStoff = new THREE.MeshBasicMaterial({ map: stirnBild(), color: ZUG_STIRN_FARBE, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
    const stirnGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5)
    const stirn = new THREE.InstancedMesh(stirnGeo, stirnStoff, 2 * ZUEGE_HOECHSTENS)
    stirn.count = 0; stirn.frustumCulled = false; stirn.renderOrder = 2
    gruppe.add(stirn)
    const stirnQ = new THREE.Quaternion(), stirnV = new THREE.Vector3(), stirnS = new THREE.Vector3()
    const stirnFarbe = new THREE.Color(1, 1, 1)
    for (let i = 0; i < 2 * ZUEGE_HOECHSTENS; i++) stirn.setColorAt(i, stirnFarbe)
    // die Lampen selbst: kleine helle Rechtecke mit leicht gerundeten Ecken (Michael, 2026-11-10: «Ja, rechteckig einbauen»; vorher Kugeln, Masse gewählt)
    const lampenGeo = new RoundedBoxGeometry(2.4, 1.4, 0.6, 3, 0.35), lampenStoff = new THREE.MeshBasicMaterial({ color: ZUG_LAMPE_FARBE, toneMapped: false })
    randSchnitt(stirnStoff, b, lage); randSchnitt(lampenStoff, b, lage)
    const lampen = new THREE.InstancedMesh(lampenGeo, lampenStoff, ZUG_LAMPEN * ZUEGE_HOECHSTENS)
    lampen.count = 0; lampen.frustumCulled = false
    gruppe.add(lampen)
    const lampeM = new THREE.Matrix4(), lampeT = new THREE.Matrix4(), lampeS = new THREE.Matrix4()
    // je Zug drei weisse vorne, zwei rote hinten; die Farbe je Lampe steht fest
    const weiss = new THREE.Color(1, 1, 1), rot = new THREE.Color(ZUG_SCHLUSS_FARBE)
    for (let i = 0; i < ZUG_LAMPEN * ZUEGE_HOECHSTENS; i++) lampen.setColorAt(i, i % ZUG_LAMPEN < 3 ? weiss : rot)
    const lampeSetzen = (nr: number, x: number, y: number, z: number) => {
      const r0 = ZUG_LAMPE_R * ZUG_BREITE
      lampeT.makeTranslation(x, y, z)
      lampeM.copy(m).multiply(lampeT).multiply(lampeS.makeScale(r0, r0, r0 * 0.5))
      lampen.setMatrixAt(nr, lampeM)
    }
    // Schiebetüren am Halt (Michael, 2026-11-11: «Bei den Türen die sich öffnen? Türe sollen Schiebetüren sein»): je offene Tür ein dunkles Loch
    // und ein Türblatt, das aussen am Wagen zur Mitte des Wagens hin gleitet; nur auf der Seite, auf der laut data/perrons3d ein Perron liegt, nur in
    // den Feldern von 4 km und 1 km (Zeiten in Menschen.ts, Gestalt und Farben gewählt)
    const tuerForm = Array.from({ length: ZUG_WAGEN + 1 }, (_, i) => tuerStellen(i, i === 0 ? ZUG_LOK_M : ZUG_WAGEN_M)), tf0 = tuerForm[1]
    const tuerHoch = tf0.oberkante - tf0.unterkante, tuerMitteY = (tf0.oberkante + tf0.unterkante) / 2, blattDick = ZUG_BREITE * 0.012
    const lochGeo = new THREE.PlaneGeometry(tf0.b, tuerHoch).rotateY(Math.PI / 2)
    const blattGeo = new RoundedBoxGeometry(blattDick, tuerHoch * 0.985, tf0.b * 0.98, 2, blattDick * 0.4)
    const lochStoff = new THREE.MeshLambertMaterial({ color: TUER_LOCH_FARBE, side: THREE.DoubleSide })
    const blattStoff = new THREE.MeshLambertMaterial({ color: TUER_BLATT_FARBE })
    randSchnitt(lochStoff, b, lage); randSchnitt(blattStoff, b, lage)
    const loecher = new THREE.InstancedMesh(lochGeo, lochStoff, TUEREN_HOECHSTENS), blaetter = new THREE.InstancedMesh(blattGeo, blattStoff, TUEREN_HOECHSTENS)
    for (const x of [loecher, blaetter]) { x.count = 0; x.frustumCulled = false; gruppe.add(x) }
    const tuerP = new THREE.Vector3(), tuerA = new THREE.Vector3(), tuerM = new THREE.Matrix4(), tuerT = new THREE.Matrix4()
    // je Tür und Halt, ob vor ihr ein Perron liegt (die Höhe seines Belags) oder nicht
    const tuerPerron = new Map<string, number | null>()
    let perronListe: Awaited<ReturnType<typeof perronsIn>> = []
    if (stufe === 'ort' || stufe === 'nah') {
      const rand = [...b.teile.values()].map((t) => t.rahmen)
      void perronsIn(Math.min(...rand.map((x) => x.e0)), Math.min(...rand.map((x) => x.n1 - x.h)), Math.max(...rand.map((x) => x.e0 + x.b)), Math.max(...rand.map((x) => x.n1)))
        .then((l) => { if (!weg) perronListe = l }).catch(() => {})
    }
    const netzVon = (geo: THREE.BufferGeometry, je: number) => {
      const n = new THREE.InstancedMesh(geo, stoff, ZUEGE_HOECHSTENS * je)
      n.count = 0; n.castShadow = true; n.frustumCulled = false
      gruppe.add(n)
      return n
    }
    const netze = { lok: netzVon(formen.lok, 1), wagen: netzVon(formen.wagen, ZUG_WAGEN - 1), steuer: netzVon(formen.steuer, 1) }
    // der Zug unter dem Strahl leuchtet schon beim Zielen auf, in der Brille unter dem Strahl jedes Controllers, auf dem Bildschirm unter der
    // Maus (Michael, 2026-10-26: «Zug unter dem Strahl beim Zielen aufleuchten lassen»); Farbe je Instanz, sonst weiss
    const hell = new THREE.Color(...ZUG_ZIEL_HELL), normal = new THREE.Color(1, 1, 1)
    for (const n of Object.values(netze)) { for (let i = 0; i < n.instanceMatrix.count; i++) n.setColorAt(i, normal) }
    let maus: THREE.Vector2 | null = null
    const mausZiel = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') return
      const r = k.renderer.domElement.getBoundingClientRect()
      maus = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1)
    }
    const mausWeg = () => { maus = null }
    k.renderer.domElement.addEventListener('pointermove', mausZiel)
    k.renderer.domElement.addEventListener('pointerleave', mausWeg)
    const zielStrahl = new THREE.Raycaster(), handDreh = new THREE.Matrix4()
    let geleuchtet = new Set<number>()
    const zielen = () => {
      const ziele = new Set<number>()
      if (k.renderer.xr.isPresenting) {
        for (const i of [0, 1]) {
          const c = k.renderer.xr.getController(i)
          if (!c.visible) continue
          zielStrahl.ray.origin.setFromMatrixPosition(c.matrixWorld)
          zielStrahl.ray.direction.set(0, 0, -1).applyMatrix4(handDreh.extractRotation(c.matrixWorld))
          const z = finden(zielStrahl.ray, ZUG_TIPP_WINKEL_BRILLE)
          if (z >= 0) ziele.add(gezeichnet[z].id)
        }
      } else if (maus) {
        zielStrahl.setFromCamera(maus, k.kamera)
        const z = finden(zielStrahl.ray, ZUG_TIPP_WINKEL)
        if (z >= 0) ziele.add(gezeichnet[z].id)
      }
      return ziele
    }
    // welcher Zug welcher ist (Michael, 2026-10-26: «welcher Zug welcher ist … nur bei 3DLand»): ein Tipp auf einen Zug zeigt über
    // ihm ein Schild mit Zug, Ziel und dem Halt laut Fahrplan; nur was im Fahrplan steht
    let gezeichnet: ZugFahrt[] = [], gewaehlt: number | null = null, schildText = ''
    const schild = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, sizeAttenuation: false }))
    schild.center.set(0.5, 0); schild.renderOrder = 6; schild.visible = false
    gruppe.add(schild)
    const schildMalen = (zeilen: string[], knopf = false, folgen: boolean | null = null) => {
      const c = document.createElement('canvas'), x = c.getContext('2d')!
      const px = 26, klein = 21, fett = `bold ${px}px Helvetica, system-ui, sans-serif`, normal = `normal ${klein}px Helvetica, system-ui, sans-serif`
      x.font = fett; let breit = x.measureText(zeilen[0]).width
      x.font = normal; for (const z of zeilen.slice(1)) breit = Math.max(breit, x.measureText(z).width)
      const hoch = px + 16 + (zeilen.length - 1) * (klein + 6), kn = Math.min(hoch - 16, SCHILD_KNOPF_PX)
      const knoepfe = (knopf ? 1 : 0) + (folgen !== null ? 1 : 0)
      c.width = Math.ceil(breit) + 20 + knoepfe * (kn + 10); c.height = hoch
      x.fillStyle = ORT_GRAU; x.beginPath(); x.roundRect(0, 0, c.width, c.height, SCHILD_RUND_PX); x.fill()
      x.fillStyle = '#ffffff'; x.font = fett; x.fillText(zeilen[0], 10, px + 4)
      x.font = normal; zeilen.slice(1).forEach((z, i) => x.fillText(z, 10, px + 8 + (i + 1) * (klein + 6)))
      const ky = (hoch - kn) / 2
      // rechts der rote Knopf «In den Führerstand» mit dem Zeichen der Züge (Michael, 2026-11-14: «In den Führerstand bei der Zuginfo einblenden.
      // Evtl als rotes Icon?»); ein Tipp darauf gilt ab knopfU (Anteil der Breite)
      if (knopf) {
        const kx = c.width - kn - 8
        x.fillStyle = '#a8102e'; x.beginPath(); x.roundRect(kx, ky, kn, kn, 8); x.fill()
        x.save(); x.translate(kx + kn * 0.14, ky + kn * 0.14); x.scale((kn * 0.72) / 24, (kn * 0.72) / 24)
        x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.lineCap = 'round'; x.lineJoin = 'round'
        x.beginPath(); x.roundRect(6, 3, 12, 14, 3); x.stroke()
        x.stroke(new Path2D('M6 10.5h12M9.5 14h.01M14.5 14h.01M8.5 21l2-4M15.5 21l-2-4'))
        x.restore()
      }
      // links davon «Kamera folgt» (Michael, 2026-11-18: «Kann man einstellen dass man beim Anklicken des Zuges die Kamera diese wenn gewünscht
      // verfolgt?»): eine Kamera als Zeichen, an wie die Symbole im Bild (Anthrazit, weisses Zeichen um 30° gedreht), aus weiss
      let folgenU: [number, number] = [2, 2]
      if (folgen !== null) {
        const kx = c.width - kn - 8 - (knopf ? kn + 10 : 0)
        x.fillStyle = folgen ? '#5a5a5a' : '#ffffff'; x.beginPath(); x.roundRect(kx, ky, kn, kn, 8); x.fill()
        if (folgen) { x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 3; x.beginPath(); x.roundRect(kx + 1.5, ky + 1.5, kn - 3, kn - 3, 7); x.stroke() }
        x.save(); x.translate(kx + kn / 2, ky + kn / 2); if (folgen) x.rotate(-Math.PI / 6)
        x.scale((kn * 0.62) / 24, (kn * 0.62) / 24); x.translate(-12, -12)
        x.strokeStyle = folgen ? '#ffffff' : '#212121'; x.lineWidth = 2; x.lineCap = 'round'; x.lineJoin = 'round'
        x.beginPath(); x.roundRect(2, 7, 14, 10, 2); x.stroke()
        x.stroke(new Path2D('M16 11l6-3.5v9L16 13'))
        x.restore()
        folgenU = [(kx - 4) / c.width, (kx + kn + 4) / c.width]
      }
      const knopfU = knopf ? (c.width - kn - 14) / c.width : 2
      schild.material.map?.dispose()
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
      schild.material.map = t; schild.material.needsUpdate = true
      schild.userData = { b: c.width * 0.00085, h: c.height * 0.00085, verhaeltnis: c.width / c.height, brilleM: 0.03, knopfU, folgenU }
      if (!k.renderer.xr.isPresenting) schild.scale.set(schild.userData.b, schild.userData.h, 1)
    }
    const uhr = (min: number | null) => {
      if (min === null) return ''
      const m = ((Math.round(min) % 1440) + 1440) % 1440
      return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
    }
    // Betriebspunkt → Bahnhofsnummer, und welche Bahnhöfe eine Seite in Taktland haben
    let uicVon: Map<string, number> | null = null, mitSeite: Set<number> | null = null, linkAbk: string | null = null
    void indexLaden().then((ix) => { mitSeite = new Set(ix.bahnhoefe.filter((b) => b.sprachen.length && !b.ohne_bahnhofseite).map((b) => b.uic)) }).catch(() => undefined)
    let mitfahrenSchl = '', mitfahrenDa = false
    // in Taktland zurück in die Virtuelle Schweiz (Michael, 2026-11-11: «wenn man einen Zug in der Landschaft sieht und in den Führerstand wechselt,
    // man nicht mehr zurück kann»): die Mitte des Felds, in dem man war, als Ort wie von einer Bahnhofseite (1 km), benannt nach dem Halt des Zugs
    const zurueckTeil = (abk: string) => {
      const [la, lo] = wgs(lage.cE, lage.cN)
      const ort = `#/3dland?lat=${la.toFixed(5)}&lon=${lo.toFixed(5)}&name=${encodeURIComponent(zn?.netz.punkte[abk] ?? abk)}&zuege=1`
      return `&zurueck=${encodeURIComponent(ort)}`
    }
    const mitfahrenSetzen = (f: ZugFahrt | null, st: ZugStelle | null) => {
      const ab = f && st ? f.halte[st.i].abk : null, bis = f ? f.halte[f.halte.length - 1].abk : null
      const schl = f && ab ? `${f.id}/${ab}` : ''
      if (schl === mitfahrenSchl) return
      mitfahrenSchl = schl
      mitfahrenDa = false
      if (!f || !ab || !bis || ab === bis || !zn) { setMitfahren(null); return }
      // der Weg über alle Halte des Zugs von hier bis zum Ziel, als Betriebspunkte der Seite «Strecke»
      const halte = f.halte.slice(st!.i).map((x) => x.abk), weg: string[] = []
      for (let i = 0; i + 1 < halte.length; i++) {
        const p = zn.punkte(halte[i], halte[i + 1])
        if (!p) { setMitfahren(null); return }
        weg.push(...(weg.length ? p.slice(1) : p))
      }
      if (!uicVon) uicVon = new Map(Object.entries(zn.netz.bahnhoefe).map(([u, a]) => [a, Number(u)]))
      const von = uicVon.get(ab), nach = uicVon.get(bis)
      if (!von || !nach || weg.some((x) => !/^[A-Z]+$/.test(x))) { setMitfahren(null); return }
      const titel = `${f.linie && f.linie !== f.gattung ? f.linie : f.gattung} ${f.nummer}`.trim()
      // nach dem Fahrplan des Zugs, von jetzt an (Michael, 2026-10-31: «in den Live-Zug hineinversetzt … gleich am Fahren»; mitfahren.ts)
      const jetzt = ix ? jetztImFahrplan(ix) : null, plan = jetzt ? zugPlan(f, jetzt.tag, jetzt.minuten, st!.i) : null
      const planTeil = plan ? `&plan=${planText({ t0: Date.now() / 1000, halte: plan.map((x) => ({ abk: x.abk, an: x.an * 60, ab: x.ab * 60 })) })}` : ''
      void titel
      // ohne Zugnummer (Michael, 2026-11-08: «"In den Führerstand nach..." ohne Zugnummer etc»)
      mitfahrenDa = true
      setMitfahren({ name: tr('In den Führerstand nach {ziel}', { ziel: f.ziel }),
                     url: `${AUF_3DLAND ? TAKTLAND_APP : ''}#/strecke?von=${von}&nach=${nach}&weg=${weg.join('.')}&fahrt=probe&fuehrerstand=1${planTeil}${AUF_3DLAND ? '&von3d=1' : zurueckTeil(ab)}` })
    }
    const linkSetzen = (abk: string | null) => {
      if (abk === linkAbk) return
      linkAbk = abk
      if (abk && zn && !uicVon) uicVon = new Map(Object.entries(zn.netz.bahnhoefe).map(([u, a]) => [a, Number(u)]))
      const uic = abk ? uicVon?.get(abk) : undefined
      setZugLink(abk && uic && mitSeite?.has(uic) ? { name: zn?.netz.punkte[abk] ?? abk, url: `${AUF_3DLAND ? TAKTLAND_APP : ''}#/bahnhof/${uic}` } : null)
    }
    const zeilenVon = (f: ZugFahrt, st: ZugStelle): string[] => {
      const name = (abk: string) => zn?.netz.punkte[abk] ?? abk
      const titel = `${f.linie && f.linie !== f.gattung ? f.linie : f.gattung} ${f.nummer}`.trim()
      const h = f.halte
      const halt = st.art === 'halt' ? h[st.i] : h[st.i + 1]
      const gleis = halt.gleis ? tr(', Gleis {g}', { g: halt.gleis }) : ''
      const zweite = st.art === 'halt'
        ? (st.i === h.length - 1 ? tr('in {halt}{gleis}, an {an}', { halt: name(halt.abk), gleis, an: uhr(halt.an) }) : st.i === 0 ? tr('in {halt}{gleis}, ab {ab}', { halt: name(halt.abk), gleis, ab: uhr(halt.ab) })
          : tr('in {halt}{gleis}, an {an}, ab {ab}', { halt: name(halt.abk), gleis, an: uhr(halt.an), ab: uhr(halt.ab) }))
        : tr('nächster Halt {halt}{gleis}, an {an}', { halt: name(halt.abk), gleis, an: uhr(halt.an ?? halt.ab) })
      // woher er kommt (Michael, 2026-11-11: «Kannst du bei den Zügen auch angeben von wo sie kommen?»): der erste Halt laut Fahrplan
      const von = name(h[0].abk)
      // Echtzeit (echtzeit.ts): die Verspätung am Halt, an dem er steht (Abfahrt), sonst am nächsten (Ankunft); die Zeiten oben laut Fahrplan
      const i = st.art === 'halt' ? st.i : st.i + 1, v = haltVerspaetung(f, i, st.tag, st.art === 'halt')
      const e = f.echt?.get(st.tag)
      const dritte = e?.halt[i] ? tr('laut Echtzeit kein Halt in {halt}', { halt: name(halt.abk) })
        // ohne Antwort der Echtzeit der Grund (Michael, 2026-11-14: «Es zeigt keine Echtzeiten mehr an kann das sein?»), sonst war für ihn nichts gemeldet
        : v === null ? (echtzeitStand.ok || !echtzeitStand.grund ? tr('laut Fahrplan, keine Echtzeit gemeldet') : tr('laut Fahrplan, Echtzeit {grund}', { grund: echtzeitStand.grund }))
        : Math.round(v) === 0 ? tr('Echtzeit: pünktlich')
        : Math.round(v) > 0 ? tr('Echtzeit: {n} Min. später', { n: Math.round(v) }) : tr('Echtzeit: {n} Min. früher', { n: -Math.round(v) })
      return [tr('{titel} von {von} nach {ziel}', { titel, von, ziel: f.ziel }), zweite, dritte]
    }
    gruppe.userData.wahl = (o: THREE.Object3D, i: number) => {
      const zug = o === netze.wagen ? Math.floor(i / (ZUG_WAGEN - 1)) : o === netze.lok || o === netze.steuer ? i : -1
      const f = gezeichnet[zug]
      if (!f) return false
      gewaehlt = gewaehlt === f.id ? null : f.id
      knopfTon(gewaehlt !== null)
      return true
    }
    gruppe.userData.abwahl = () => { gewaehlt = null }
    if (import.meta.env.VITE_S3D_TEST) (window as unknown as { s3dZugWaehlen: unknown }).s3dZugWaehlen = (i = 0) => { gewaehlt = gezeichnet[i]?.id ?? null; return gezeichnet.length }
    if (import.meta.env.VITE_S3D_TEST) (window as unknown as { s3dFolgen: unknown }).s3dFolgen = (an?: boolean) => {
      if (an !== undefined) verfolgt = !an || gewaehlt === null ? null : { fahrt: gewaehlt, letzt: null, weg: 0 }
      const z = gezeichnet.findIndex((f) => f.id === gewaehlt), c = zugMitte(z)
      return { an: !!verfolgt, kamera: k.kamera.position.toArray(), ziel: k.steuerung.target.toArray(), zug: c ? k.wurzel.localToWorld(c).toArray() : null }
    }
    if (import.meta.env.VITE_S3D_TEST) (window as unknown as { s3dZugSchild: unknown }).s3dZugSchild = (id?: number) => {
      if (id !== undefined) gewaehlt = id
      return { schild: schildText, zuege: gezeichnet.map((f) => [f.id, f.gattung, f.nummer]), alle: fahrten.filter((f) => f.echt).map((f) => [f.id, f.nummer, [...f.echt!.entries()]]) }
    }
    // die Mitten der Wagen jedes gezeichneten Zugs im Raum des Modells, für den Tipp knapp daneben
    const mitten: THREE.Vector3[][] = []
    /** die Mitte eines gezeichneten Zugs im Raum des Modells (Mittel seiner Wagen) */
    const zugMitte = (z: number) => {
      const ms = z >= 0 ? mitten[z] : undefined
      if (!ms?.length) return null
      const c = new THREE.Vector3(); let n = 0
      for (const p of ms) if (p) { c.add(p); n++ }
      return n ? c.divideScalar(n) : null
    }
    // beim Wechsel in den Führerstand: der gewählte Zug und wo die Kamera zu ihm steht
    zugBlickRef.current = () => {
      const c = gewaehlt === null ? null : zugMitte(gezeichnet.findIndex((f) => f.id === gewaehlt))
      if (!c || gewaehlt === null || k.renderer.xr.isPresenting) return null
      const a = k.wurzel.worldToLocal(k.kamera.position.clone()).sub(c)
      return { fahrt: gewaehlt, versatz: [a.x, a.y, a.z] }
    }
    // für die km-Knöpfe: der gewählte oder verfolgte Zug (stufenWechsel, seit 2026-12-08)
    zugJetzt = () => {
      const id = verfolgt?.fahrt ?? gewaehlt
      if (id === null || k.renderer.xr.isPresenting) return null
      const c = zugMitte(gezeichnet.findIndex((f) => f.id === id)), lg = k.wurzel.userData.lage as { cE: number; cN: number } | undefined
      if (!c || !lg) return null
      const a = k.wurzel.worldToLocal(k.kamera.position.clone()).sub(c)
      return { fahrt: id, versatz: [a.x, a.y, a.z], e: lg.cE + c.x * 1000, n: lg.cN - c.z * 1000, folgt: verfolgt?.fahrt === id }
    }
    // nach dem Wechsel der Stufe: die Kamera einige Bilder lang wieder zum Zug, falls die Stufe ihren eigenen Blick noch setzt
    let wechsel = stufenWechsel && stufenWechsel.stufe === stufe && stufenWechsel.bis > performance.now() ? { w: stufenWechsel, mal: 0 } : null
    // zurück aus dem Führerstand (Michael, 2026-11-11: «muss oberhalb des Zuges aus dem selben Winkel und Entfernung Sicht auf den Zug geschaltet
    // werden. Die Kamera muss vom gleichbleibenden Kamerastandort den Zug verfolgen bis er aus dem Ausschnitt fährt oder man die Perspektive selber
    // wechselt»): sobald der Zug gezeichnet ist, steht die Kamera wie beim Wechsel zu ihm, danach bleibt sie stehen und schaut ihm nach; eigenes
    // Drehen oder Zoomen (start der Steuerung) beendet es, ebenso wenn er RUECKKEHR_WEG_BILDER Bilder lang fehlt; nicht in der Brille
    let folgt = rueckkehr && rueckkehr.stufe === stufe && (rueckkehr.bis ?? 0) > performance.now() ? { r: rueckkehr, gesetzt: false, weg: 0 } : null
    const folgenLos = () => { folgt = null }
    // «Kamera folgt» im Schild: Kamera und Ziel rücken je Bild um so viel, wie der Zug gefahren ist; Drehen und Zoomen um ihn bleiben, es endet mit
    // dem Knopf, wenn ein anderer Zug gewählt ist oder er RUECKKEHR_WEG_BILDER Bilder lang fehlt; ein Tipp daneben schliesst nur das Schild; nicht in der Brille
    let verfolgt: { fahrt: number; letzt: THREE.Vector3 | null; weg: number } | null = null
    k.steuerung.addEventListener('start', folgenLos)
    /** welcher gezeichnete Zug dem Strahl am nächsten liegt, bis grenze (Winkel vom Ursprung des Strahls), sonst -1 */
    const finden = (r: THREE.Ray, grenze: number) => {
      let best = -1, bestWinkel = grenze
      const w = new THREE.Vector3(), zu = new THREE.Vector3()
      mitten.forEach((liste, i) => {
        if (i >= gezeichnet.length) return
        for (const p of liste) {
          w.copy(p); k.wurzel.localToWorld(w)
          zu.copy(w).sub(r.origin)
          const lang = zu.length()
          if (lang < 1e-9 || zu.dot(r.direction) <= 0) continue
          const winkel = zu.angleTo(r.direction)
          if (winkel < bestWinkel) { bestWinkel = winkel; best = i }
        }
      })
      return best
    }
    gruppe.userData.schildTipp = (r: THREE.Raycaster) => {
      if (!schild.visible || k.renderer.xr.isPresenting) return false
      const t = r.intersectObject(schild, false)[0]
      if (!t?.uv) return false
      const fu = schild.userData.folgenU as [number, number] | undefined
      if (fu && t.uv.x >= fu[0] && t.uv.x <= fu[1] && gewaehlt !== null) {
        verfolgt = verfolgt?.fahrt === gewaehlt ? null : { fahrt: gewaehlt, letzt: null, weg: 0 }
        knopfTon(verfolgt !== null)
        return true
      }
      if (!mitfahrenDa || !(schild.userData.knopfU < 1) || t.uv.x < schild.userData.knopfU) return false
      fuehrerstandRef.current()
      return true
    }
    gruppe.userData.nahe = (r: THREE.Ray, grenze: number) => {
      const f = gezeichnet[finden(r, grenze)]
      if (!f) return false
      gewaehlt = gewaehlt === f.id ? null : f.id
      knopfTon(gewaehlt !== null)
      return true
    }
    const teile = [...b.teile.values()]
    const drin = (e: number, n: number) => teile.some((t) => imRaster(t.raster, e, n))
    const rand = teile.map((t) => t.rahmen)
    const e0 = Math.min(...rand.map((x) => x.e0)), e1 = Math.max(...rand.map((x) => x.e0 + x.b))
    const n0 = Math.min(...rand.map((x) => x.n1 - x.h)), n1 = Math.max(...rand.map((x) => x.n1))
    let fahrten: ZugFahrt[] = [], ix: ZugIndex | null = null, zn: ZugNetz | null = null
    let kopplung: Kopplung = new Map()
    const spuren = new Map<string, number[]>()
    // je Bahnhof die Richtung «links» des ersten Zugs dort: so liegt eine Spur für Züge beider Richtungen auf derselben Seite
    const spurSeite = new Map<string, [number, number]>()
    // je Bahnhof das Gleisfeld quer zum Weg laut swissTLM3D, in Metern links der Richtung in spurSeite; 'laedt', solange es lädt, null ohne Feld
    const felder = new Map<string, { t0: number; t1: number } | null | 'laedt'>()
    // je Bahnhof die Lage seiner Gleise laut Sektortafeln der SBB auf den Achsen von swissTLM3D (pipeline/build_gleise3d.py; Michael,
    // 2026-10-30: «Kann man die Züge auf den richtigen Gleisen fahren lassen? … Unterirdische Gleise nicht berücksichtigen»)
    let gleisLage: Record<string, Record<string, [number, number, number]>> | null = null
    void holen<{ bahnhoefe: Record<string, Record<string, [number, number, number]>> }>('data/gleise3d.json')
      .then((d) => { gleisLage = d.bahnhoefe }).catch(() => undefined)
    /** wie weit (in Spuren um die Mitte) das Gleis eines Halts neben dem Weg liegt, null ohne Gleis */
    const spurVon = (abk: string, gleis: string | null) => {
      const g = gleisNummer(gleis), liste = spuren.get(abk)
      if (g === null || !liste) return null
      // in Zugbreiten der gezeichneten Form
      const halb = (liste.length - 1) / 2
      return (liste.indexOf(g) - halb) * Math.min(ZUG_SPUR, halb ? ZUG_SPUR_HOECHSTENS / halb : ZUG_SPUR)
    }
    let unterwegs: Array<{ f: ZugFahrt; st: ZugStelle }> = [], neuUm = 0
    // Ausweichen (Michael, 2026-10-30, Zürich Vorbahnhof: zwei Züge in derselben Richtung fuhren ineinander, «Das sollte nicht passieren»): je Zug
    // die Lage im letzten Bild (Lok und Steuerwagen); alle 2 s bekommt jeder Zug, der neben einem anderen in derselben Richtung liegt, eine freie
    // Spur daneben (ZUG_AUSWEICHEN), und gleitet mit ZUG_AUSWEICHEN_JE_S Spuren je Sekunde hin
    const zugLage = new Map<number, { ve: number; vn: number; he: number; hn: number }>()
    const ausweich = new Map<number, { ziel: number; jetzt: number }>()
    let letztesBild = performance.now()
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), gross = new THREE.Vector3(1, 1, 1), skala = new THREE.Vector3(), neigung = new THREE.Quaternion(), querAchse = new THREE.Vector3(1, 0, 0), oben = new THREE.Vector3(0, 1, 0)
    const mitte = new THREE.Vector3(), auge = new THREE.Vector3()
    const ausweichenWaehlen = () => {
      const breite = ZUG_BREITE * mass * gross.x * 1000, schrittM = ZUG_SPUR * breite, laengeM = ZUG_GANZ_M * mass * gross.x
      const da = unterwegs.map((u) => u.f.id).filter((id) => zugLage.has(id)).sort((a, z) => a - z)
      const gesetzt: Array<{ id: number; me: number; mn: number; de: number; dn: number; ziel: number }> = []
      for (const id of da) {
        const l = zugLage.get(id)!, a = ausweich.get(id) ?? { ziel: 0, jetzt: 0 }
        const lang = Math.hypot(l.ve - l.he, l.vn - l.hn) || 1, de = (l.ve - l.he) / lang, dn = (l.vn - l.hn) / lang
        // die Mitte ohne den eigenen Ausweichversatz, links ist (−dn, de)
        const me = (l.ve + l.he) / 2 + dn * a.jetzt * schrittM, mn = (l.vn + l.hn) / 2 - de * a.jetzt * schrittM
        const frei = (c: number) => gesetzt.every((o) => {
          if (de * o.de + dn * o.dn < 0.7) return true
          const ae = me - dn * c * schrittM - (o.me - o.dn * o.ziel * schrittM), an = mn + de * c * schrittM - (o.mn + o.de * o.ziel * schrittM)
          return Math.abs(ae * de + an * dn) > laengeM || Math.abs(-ae * dn + an * de) > breite * 1.05
        })
        const ziel = ZUG_AUSWEICHEN.find(frei) ?? a.ziel
        if (ziel || a.jetzt) ausweich.set(id, { ziel, jetzt: a.jetzt }); else ausweich.delete(id)
        gesetzt.push({ id, me, mn, de, dn, ziel })
      }
      for (const id of [...ausweich.keys()]) if (!zugLage.has(id)) ausweich.delete(id)
      zugLage.clear()
    }
    // in den Feldern von 4 km und 1 km auf die Gleisachsen aus swissTLM3D (data/gleishoehe): der Weg rückt auf die nächste Achse bis
    // ZUG_GLEIS_SUCHE_M daneben, die Höhe ist die der Achse (Michael, 2026-10-30, Bern Brünnen Westside: «Zug fährt … durch den Platz statt auf den
    // Schienen»; die Gleise liegen dort unter der Überdeckung, unter dem Gelände ist der Zug nun verdeckt, ebenso in Tunneln); weiter weg sind die
    // Züge viel grösser als das Gleisfeld, dort bleibt es beim Weg und beim Gelände
    let gleisNetz: Map<string, Array<[number, number, number, number, number, number, boolean]>> | null = null
    const ZELLE = 25
    if (stufe === 'ort' || stufe === 'nah') {
      const punkte: Array<[number, number]> = []
      for (let e = e0; e <= e1 + 1; e += 5000) for (let n = n0; n <= n1 + 1; n += 5000) punkte.push([Math.min(e, e1), Math.min(n, n1)])
      void gleisLaden(punkte).then((st) => {
        if (weg) return
        const netz = new Map<string, Array<[number, number, number, number, number, number, boolean]>>()
        for (const g of st) for (let i = 1; i < g.e.length; i++) {
          const a: [number, number, number, number, number, number, boolean] = [g.e[i - 1], g.n[i - 1], g.z[i - 1], g.e[i], g.n[i], g.z[i], g.tunnel]
          if (Math.max(a[0], a[3]) < e0 - 100 || Math.min(a[0], a[3]) > e1 + 100 || Math.max(a[1], a[4]) < n0 - 100 || Math.min(a[1], a[4]) > n1 + 100) continue
          const k = `${Math.floor((a[0] + a[3]) / 2 / ZELLE)}_${Math.floor((a[1] + a[4]) / 2 / ZELLE)}`
          ;(netz.get(k) ?? netz.set(k, []).get(k)!).push(a)
        }
        gleisNetz = netz
      }).catch(() => {})
    }
    /** je Zug, Abschnitt und Stelle im Raster die Lage quer zum Weg und die Höhe, roh (zugQuer), damit sie nicht jedes Bild neu gesucht werden */
    const querCache = new Map<string, [number, number, number, number, number]>()
    /** der nächste Punkt einer Gleisachse bis ZUG_GLEIS_SUCHE_M, mit Höhe und ob sie im Tunnel liegt; die Stücke sind höchstens 20 m lang, darum genügt der Umkreis */
    const gleisBei = (e: number, n: number, de: number, dn: number, weit = ZUG_GLEIS_SUCHE_M): [number, number, number, boolean] | null => {
      if (!gleisNetz) return null
      // Achsen ausserhalb von Tunneln gehen vor (unter der Halle von Zürich HB liegen die Bahnhöfe Löwenstrasse und Museumstrasse im Tunnel)
      let best = weit * weit, raus: [number, number, number, boolean] | null = null
      let bestT = best, rausT: [number, number, number, boolean] | null = null
      const ce = Math.floor(e / ZELLE), cn = Math.floor(n / ZELLE), r = Math.ceil(weit / ZELLE) + 1
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const a of gleisNetz.get(`${ce + i}_${cn + j}`) ?? []) {
        const se = a[3] - a[0], sn = a[4] - a[1], l2 = se * se + sn * sn
        // nur Achsen etwa in Richtung des Wegs, und nur quer zum Weg auf sie geschoben: Weichen und quer liegende Stücke am Prellbock
        // zerrissen sonst den Zug
        if (!l2 || Math.abs(se * de + sn * dn) < ZUG_GLEIS_WINKEL * Math.sqrt(l2)) continue
        const qe = -dn, qn = de, nenner = se * qn - sn * qe
        const t = ((e - a[0]) * qn - (n - a[1]) * qe) / nenner
        if (t < 0 || t > 1) continue
        const pe = a[0] + t * se, pn = a[1] + t * sn, d = (pe - e) ** 2 + (pn - n) ** 2
        if (a[6]) { if (d < bestT) { bestT = d; rausT = [pe, pn, a[2] + t * (a[5] - a[2]), true] } }
        else if (d < best) { best = d; raus = [pe, pn, a[2] + t * (a[5] - a[2]), false] }
      }
      return raus ?? rausT
    }
    void (async () => {
      ix = await zugIndexLaden()
      if (weg) return
      if (!ix) { setZugZeile(tr('Züge: der Fahrplan ist hier nicht geladen.')); return }
      const [liste, netzDa] = await Promise.all([zuegeLaden(ix, e0, n0, e1, n1).catch(() => []), zugNetzLaden().catch(() => null)])
      if (weg) return
      fahrten = liste; zn = netzDa; kopplung = kopplungFinden(liste); fluegelFinden(liste)
      // je Bahnhof die Gleise der Reihe nach (nur die Zahl am Anfang: «2A-D» ist Gleis 2, «7 / 8» Gleis 7)
      const je = new Map<string, Set<number>>()
      for (const f of liste) for (const x of f.halte) {
        const g = gleisNummer(x.gleis)
        if (g !== null) (je.get(x.abk) ?? je.set(x.abk, new Set()).get(x.abk)!).add(g)
      }
      for (const [abk, g] of je) spuren.set(abk, [...g].sort((a, z) => a - z))
      const st = /^\d{8}$/.test(ix.stand) ? `${Number(ix.stand.slice(6))}.${Number(ix.stand.slice(4, 6))}.${ix.stand.slice(0, 4)}` : ix.stand
      // nur kurz, was es heisst, steht in der Anleitung (Michael, 2026-11-08: «Züge nach Fahrplan... weg. Das steht ja im Beschrieb. Evtl für 3 Sek.
      // Einblenden "Züge fahren nach Fahrplan und nicht live"»)
      void st
      if (!zn) { setZugZeile(tr('Züge: das Netz konnte nicht geladen werden.')); return }
      // Echtzeit (Michael, 2026-11-11: «ok gehen wirs an»): alle ECHTZEIT_ALLE_MS die Fahrten, die jetzt unterwegs sind (nach der Uhr, nicht nach
      // der Zeit der Szene), solange die Seite sichtbar ist
      const echtzeit = async () => {
        if (weg || !ix) return
        if (document.visibilityState === 'visible') {
          const jetzt = jetztImFahrplan(ix, new Date())
          await echtzeitHolen(ix, fahrten.filter((f) => zugStelle(f, jetzt.tag, jetzt.minuten) || zugStelle(f, jetzt.tag, jetzt.minuten + 60)))
          neuUm = 0
        }
        if (!weg) window.setTimeout(() => void echtzeit(), ECHTZEIT_ALLE_MS)
      }
      await echtzeit()
      if (weg) return
      setZugZeile(echtzeitStand.ok ? tr('Züge nach Fahrplan, Verspätungen in Echtzeit, wo gemeldet') : tr('Züge fahren nach Fahrplan und nicht live'))
      setTimeout(() => { if (!weg) setZugZeile(null) }, HINWEIS_KURZ_MS)
    })()
    /** je stehendem Zug, der hinter anderen auf demselben Gleis steht, wie viele Züge vor ihm stehen */
    const hintereinander = new Map<number, number>()
    const schritt = () => {
      if (!ix || !zn) return
      const jetzt = jetztImFahrplan(ix)
      // wer unterwegs ist, alle 2 s neu; wo genau, in jedem Bild
      if (performance.now() > neuUm) {
        neuUm = performance.now() + 2000
        unterwegs = []
        for (const f of fahrten) { const st = zugStelle(f, jetzt.tag, jetzt.minuten); if (st) unterwegs.push({ f, st: st }) }
        for (const u of unterwegs) { const st = zugStelle(u.f, jetzt.tag, jetzt.minuten); if (st) u.st = st }
        // gekoppelte Züge nur einmal, der mit Echtzeit vor dem nach Fahrplan (kopplungFinden in src/zuege3d.ts)
        const doppelt = gekoppeltWeg(kopplung, unterwegs)
        if (doppelt.size) unterwegs = unterwegs.filter((u) => !doppelt.has(u.f.id))
        // stehen mehrere Züge zugleich am selben Bahnhof auf demselben Gleis, steht der später angekommene hinter dem ersten (Michael, 2026-11-07,
        // Lausanne um 03:16: «zwei Züge ineinander … zudem verkeilt»: der N1 und der N9 halten laut Fahrplan beide auf Gleis 5, sie standen an
        // derselben Stelle, das Ausweichen schob den einen schräg aufs Nachbargleis); die Reihenfolge nach der Ankunft, eine Annahme
        hintereinander.clear()
        const gruppen = new Map<string, Array<{ id: number; an: number }>>()
        // was beim Teilen und Zusammenhängen nicht gezeichnet wird, steht auch niemandem im Weg
        const ohneFluegel = fluegelWeg(unterwegs)
        for (const u of unterwegs) {
          if (u.st.art !== 'halt' || ohneFluegel.has(u.f.id)) continue
          const hh = u.f.halte[u.st.i], g = gleisNummer(hh.gleis)
          if (g === null) continue
          const schluessel = `${hh.abk}|${g}`
          ;(gruppen.get(schluessel) ?? gruppen.set(schluessel, []).get(schluessel)!).push({ id: u.f.id, an: hh.an ?? hh.ab ?? 0 })
        }
        for (const liste of gruppen.values()) {
          if (liste.length < 2) continue
          liste.sort((x, y) => x.an - y.an || x.id - y.id)
          liste.forEach((x, i) => { if (i) hintereinander.set(x.id, i) })
        }
        ausweichenWaehlen()
      }
      const jetztMs = performance.now(), dt = Math.min(0.5, (jetztMs - letztesBild) / 1000)
      letztesBild = jetztMs
      for (const a of ausweich.values()) {
        const d = a.ziel - a.jetzt, gehen = ZUG_AUSWEICHEN_JE_S * dt
        a.jetzt = Math.abs(d) <= gehen ? a.ziel : a.jetzt + Math.sign(d) * gehen
      }
      let zahl = 0, neueWege = 0, zeigt = false, tuerZahl = 0
      const neueTueren: OffeneTuer[] = []
      // aus der Ferne grösser, damit man die Züge in der ganzen Region sieht: mindestens ZUG_FERN des Abstands der Kamera lang
      k.wurzel.getWorldPosition(mitte)
      const cam = k.renderer.xr.isPresenting ? k.renderer.xr.getCamera() : k.kamera
      const abstand = cam.getWorldPosition(auge).distanceTo(mitte) / Math.max(1e-9, k.wurzel.scale.x)
      // in den Feldern von 4 km und 1 km kleiner, sonst ragen die Züge über die Dächer (Michael, 2026-10-28, Bern: «ungefähr 60% von dieser
      // jetzigen Größe»)
      gross.setScalar(Math.max(1, (abstand * ZUG_FERN) / laenge) * (stufe === 'nah' ? ZUG_NAH_1KM_MASS : stufe === 'ort' ? ZUG_NAH_MASS : 1))
      skala.copy(gross).multiplyScalar(mass)
      // geteilte und zusammengehängte Züge: solange der ankommende steht, zeigt er den Zug, danach die Hälften (fluegelWeg in src/zuege3d.ts)
      const stellen = new Map(unterwegs.map((u) => [u.f, zugStelle(u.f, jetzt.tag, jetzt.minuten)]))
      const fluegel = fluegelWeg(unterwegs.flatMap((u) => { const st = stellen.get(u.f); return st ? [{ f: u.f, st }] : [] }))
      for (const u of unterwegs) {
        if (zahl >= ZUEGE_HOECHSTENS) break
        const st = stellen.get(u.f)
        if (!st || fluegel.has(u.f.id)) continue
        // eine Hälfte: Lok, ein Wagen, Steuerwagen; letzt ist der Steuerwagen
        const letzt = u.f.halb ? ZUG_HALB_LETZT : ZUG_WAGEN
        const zugGanzM = ZUG_LOK_M + letzt * (ZUG_WAGEN_M + ZUG_LUECKE_M)
        const h = u.f.halte
        // am Halt: am Anfang des Wegs zum nächsten Halt, am Ende am Schluss des Wegs vom letzten; j ist der Halt am Anfang des Wegs
        const [j, anteil] = st.art === 'fahrt' ? [st.i, st.anteil] : st.i + 1 < h.length ? [st.i, 0] : [st.i - 1, 1]
        // neue Wege nur einige je Bild, sonst stockt das Bild beim Einschalten
        const wegVon = (i: number) => {
          const schluessel = `${h[i].abk}>${h[i + 1].abk}`
          if (!gerechnet.has(schluessel)) { if (neueWege++ > 6) return undefined; gerechnet.add(schluessel) }
          return zn!.weg(h[i].abk, h[i + 1].abk)
        }
        const fw = wegVon(j)
        if (!fw) continue
        const ende = wegEnde(fw)
        let sM = st.art === 'fahrt' ? wegStelle(st, ende) : anteil * ende
        // die Wagen hinter der Spitze: vor dem Anfang des Wegs auf dem Weg davor, ohne ihn gerade nach hinten
        const vorher = j > 0 ? wegVon(j - 1) : null
        const geradeZurueck = (w: Fahrweg, sm: number): [number, number] => {
          const a0 = lageBei(w, 0), a1 = lageBei(w, Math.min(wegEnde(w), 60)), [e0, n0] = lv95(a0.lat, a0.lon), [e1, n1] = lv95(a1.lat, a1.lon)
          const d = Math.hypot(e1 - e0, n1 - n0) || 1
          return [e0 + ((e1 - e0) / d) * sm, n0 + ((n1 - n0) / d) * sm]
        }
        // kehrt der Zug am Halt um (Kopfbahnhof, Michael, 2026-10-29: «die roten Lichter vorne in Fahrtrichtung»), lägen die Wagen hinter der
        // Lok auf dem Weg davor, also vor ihr auf demselben Gleis, und der Steuerwagen führte; dann steht der ganze Zug auf dem Weg danach, die
        // Lok eine Zuglänge weiter (eine Annahme: wie der Zug wirklich wendet, steht in keiner Quelle)
        let wendet = false
        if (vorher && sM < ZUG_GANZ_M * mass * gross.x) {
          const r = (a: { lat: number; lon: number }, z: { lat: number; lon: number }) => { const [e0, n0] = lv95(a.lat, a.lon), [e1, n1] = lv95(z.lat, z.lon); return [e1 - e0, n1 - n0] }
          const [ae, an] = r(lageBei(fw, 0), lageBei(fw, Math.min(ende, 60)))
          const ve = wegEnde(vorher), [be, bn] = r(lageBei(vorher, Math.max(0, ve - 60)), lageBei(vorher, ve))
          if ((ae * be + an * bn) < -0.5 * Math.hypot(ae, an) * Math.hypot(be, bn)) { sM = Math.min(ende, ZUG_GANZ_M * mass * gross.x); wendet = true }
        }
        // hinter den Zügen davor auf demselben Gleis, je eine Zuglänge und eine Lücke
        sM -= (hintereinander.get(u.f.id) ?? 0) * ((u.f.halb ? zugGanzM : ZUG_GANZ_M) + ZUG_LUECKE_M) * mass * gross.x
        const imTunnel = (sm: number) => {
          if (sm >= 0) return fw.tunnel.some(([a, z]) => sm >= a && sm <= z)
          if (!vorher || wendet) return false
          const sv = wegEnde(vorher) + sm
          return vorher.tunnel.some(([a, z]) => sv >= a && sv <= z)
        }
        // der Weg davor endet nicht immer dort, wo dieser beginnt (am Halt verschiedene Punkte des Bahnhofs, in Bern bis 70 m auseinander): die Wagen
        // hinter der Lok lagen dann weit weg, dazwischen ein Sprung (Michael, 2026-11-17: «im Zickzack»); darum wird der Weg davor um den Unterschied
        // verschoben, an seinem Ende ganz, ZUG_ANSCHLUSS_M davor nicht mehr (gewählt)
        let anschlussE = 0, anschlussN = 0
        if (vorher) {
          const a0 = lageBei(fw, 0), z0 = lageBei(vorher, wegEnde(vorher)), [ae0, an0] = lv95(a0.lat, a0.lon), [ze0, zn0] = lv95(z0.lat, z0.lon)
          anschlussE = ae0 - ze0; anschlussN = an0 - zn0
        }
        const stelle = (sm: number): [number, number] => {
          if (sm >= 0) { const p = lageBei(fw, Math.min(sm, ende)); return lv95(p.lat, p.lon) }
          // wendet der Zug, zeigt der Weg davor in die Gegenrichtung; die Linie quer zum Weg (zugQuer) mischte sonst beide Richtungen
          if (!vorher || wendet) return geradeZurueck(fw, sm)
          const sv = wegEnde(vorher) + sm, f = Math.max(0, 1 + sm / ZUG_ANSCHLUSS_M)
          const [pe, pn] = sv < 0 ? geradeZurueck(vorher, sv) : (() => { const p = lageBei(vorher, sv); return lv95(p.lat, p.lon) })()
          return [pe + anschlussE * f, pn + anschlussN * f]
        }
        const [es, ns] = stelle(sM)
        const mJeM = mass * gross.x
        // gezeichnet, solange die Spitze oder das Ende im Modell ist; was über den Rand ragt, schneidet randSchnitt ab
        if (!drin(es, ns)) { const [ee, ne] = stelle(sM - zugGanzM * mJeM); if (!drin(ee, ne)) continue }
        // Anfang und Ende jedes Wagens; die Höhe dort geglättet über ZUG_GLATT_M entlang des Zugs, jeder Wagen von seinem
        // Ende zum Anfang geneigt: so liegen die Wagen aneinander statt in Stufen (Michael, 2026-10-26: «nicht so holpern»)
        const enden: Array<{ s: number; e: number; n: number; h: number; tunnel: boolean; er: number; nr: number }> = []
        let ab = 0
        for (let w = 0; w <= letzt; w++) {
          const lM = (w === 0 ? ZUG_LOK_M : ZUG_WAGEN_M) * mJeM
          for (const sm of [sM - ab, sM - ab - lM]) {
            const [e, n] = stelle(sm), [e2, n2] = stelle(sm - 10), dl = Math.hypot(e - e2, n - n2) || 1
            const g = gleisBei(e, n, (e - e2) / dl, (n - n2) / dl)
            // eine Achse im Tunnel verschiebt den Zug nicht (unter der Halle von Zürich HB zerriss es sonst die Züge), sie verdeckt ihn nur
            enden.push(g && !g[3] ? { s: sm, e: g[0], n: g[1], h: g[2], tunnel: false, er: e, nr: n }
              : (() => {
                // unter einer Überdeckung (Achse laut swissTLM3D im Tunnel) die Höhe der Achse, nicht die des Geländes darüber (Michael, 2026-11-13,
                // Bern: «Einige Züge stehen in Bern zu weit oben (auf der Terrasse)»: sonst lag der Wagen auf der Grossen Schanze)
                const tn = !!g && (g[0] - e) ** 2 + (g[1] - n) ** 2 < ZUG_TUNNEL_NAH_M ** 2
                return { s: sm, e, n, h: tn ? g![2] : bestandHoehe(b, e, n), tunnel: tn, er: e, nr: n }
              })())
          }
          ab += lM + ZUG_LUECKE_M * mJeM
        }
        const fenster = ZUG_GLATT_M * mJeM
        // die Spur im Bahnhof: am Halt ganz, davor und danach gleitend (ZUG_SPUR_ANLAUF_M), dazwischen ZUG_LINKS
        const spurA = spurVon(h[j].abk, h[j].gleis), spurB = spurVon(h[j + 1].abk, h[j + 1].gleis)
        const anlauf = ZUG_SPUR_ANLAUF_M * Math.max(1, gross.x)
        // je Wagen nach seiner eigenen Stelle: so wechselt jeder Wagen dort die Spur, wo die Lok es tat, statt dass der ganze Zug
        // auf einmal quer rückt (Michael, 2026-10-30, Zürich HB: «verschiebt sich der ganze Zug schräg über die Gleise»)
        // von ZUG_SPUR_ANLAUF_M bis ZUG_SPUR_GERADE_M vor und nach dem Halt sanft auf die Spur (Glockenform), näher ganz darauf, damit der Zug
        // gerade einfährt (Michael, 2026-10-30: «200 bis 600 Meter vor dem Bahnhof langsam aber sicher in die richtige Gleise einspuren … Das Gleiche
        // gilt fürs Ausfahren»)
        const gerade = ZUG_SPUR_GERADE_M * Math.max(1, gross.x)
        const weich = (d: number) => { const t = Math.max(0, Math.min(1, (anlauf - d) / (anlauf - gerade))); return t * t * (3 - 2 * t) }
        const anteile = (s: number) => {
          let a = spurA === null ? 0 : weich(Math.abs(s)), c = spurB === null ? 0 : weich(Math.abs(ende - s))
          if (a + c > 1) { const t = a + c; a /= t; c /= t }
          return [a, c]
        }
        const seiteBei = (abk: string, le: number, ln: number) => {
          const ref = spurSeite.get(abk) ?? (spurSeite.set(abk, [le, ln]), [le, ln])
          return le * ref[0] + ln * ref[1] >= 0 ? 1 : -1
        }
        // die Spur eines Gleises in Metern links der Richtung in spurSeite: im Gleisfeld laut swissTLM3D die Nummern der Reihe nach
        // vom einen Rand zum andern, ohne Feld um den Weg (spurVon in Zugbreiten)
        const spurM = (abk: string, gleis: string | null, roh: number, an: { lat: number; lon: number }) => {
          // das Gleis laut Sektortafeln: sein Abstand quer zur Richtung in spurSeite vom Halt im Netz
          if (!uicVon && zn) uicVon = new Map(Object.entries(zn.netz.bahnhoefe).map(([u, a]) => [a, Number(u)]))
          const gn = gleisNummer(gleis), uic = uicVon?.get(abk), lg = uic && gn !== null ? gleisLage?.[String(uic)]?.[String(gn)] : undefined
          if (lg) {
            const ref = spurSeite.get(abk)!, [pe, pn] = lv95(an.lat, an.lon)
            return (lg[0] - pe) * ref[0] + (lg[1] - pn) * ref[1]
          }
          let feld = felder.get(abk)
          if (feld === undefined) {
            felder.set(abk, 'laedt')
            const ref = spurSeite.get(abk)!, [pe, pn] = lv95(an.lat, an.lon)
            void gleisLaden([[pe, pn]]).then((st) => { felder.set(abk, gleisFeld(st, pe, pn, ref[0], ref[1])) }).catch(() => felder.set(abk, null))
            feld = 'laedt'
          }
          const liste = spuren.get(abk)!, g = gleisNummer(gleis)!
          if (feld && feld !== 'laedt' && liste.length > 1) return feld.t0 + ((feld.t1 - feld.t0) * liste.indexOf(g)) / (liste.length - 1)
          return roh * ZUG_BREITE * mass * gross.x * 1000
        }
        const anfang = spurA === null ? null : lageBei(fw, 0), schluss = spurB === null ? null : lageBei(fw, ende)
        let lokE = 0, lokN = 0, steuerE = 0, steuerN = 0
        // wie weit die Türen offen sind: am Halt laut Fahrplan, nach der Ankunft auf, vor der Abfahrt zu
        let tuerAuf = 0, tuerSeit = 0, tuerBis = 0
        if (st.art === 'halt' && perronListe.length) {
          const [an, ab] = haltZeiten(u.f, st.i)
          const mm = jetzt.minuten >= an - 1e-6 && jetzt.minuten <= ab + 1e-6 ? jetzt.minuten : jetzt.minuten + 1440
          tuerSeit = (mm - an) * 60; tuerBis = (ab - mm) * 60
          if (tuerSeit + tuerBis >= TUER_HALT_AB_S) tuerAuf = Math.max(0, Math.min(1, Math.min(tuerSeit - TUER_AUF_NACH_S, tuerBis - TUER_ZU_VOR_S) / TUER_BEWEGT_S))
        }
        const aus = ausweich.get(u.f.id)?.jetzt ?? 0
        // im Gleisfeld bleiben (Michael, 2026-10-31, Lausanne: «Bei der östlichen Ausfahrt … fährt der Zug irgendwo in der Luft»): der Versatz zur
        // Spur des Gleises gilt quer zum Weg; wo die Gleise in der Weichenzone zusammenlaufen, lag der Zug so neben dem Gleisfeld, über der Strasse,
        // auf der Höhe der Gleise. Liegt an der versetzten Stelle keine Gleisachse bis ZUG_IM_FELD_M daneben, rückt er zum Weg zurück, bis eine da ist,
        // und nimmt ihre Höhe; ohne Gleisachsen (Region) bleibt alles wie es war
        const imGleisfeld = (be: number, bn: number, oe: number, on: number, de: number, dn: number): [number, number, number | null] => {
          if (!gleisNetz) return [be + oe, bn + on, null]
          for (const t of [1, 0.75, 0.5, 0.25, 0]) {
            const g = gleisBei(be + oe * t, bn + on * t, de, dn, ZUG_IM_FELD_M)
            // auf die Achse selbst, nicht nur in ihre Nähe (Michael, 2026-11-10, Schüpfen: «Ein Zug Linie Bern Biel Bienne fährt ziemlich neben der
            // Strecke»: der Versatz nach links liess den Zug bis ZUG_IM_FELD_M neben dem linken Gleis im Gras stehen)
            if (g && !g[3]) return [g[0], g[1], t === 1 ? null : g[2]]
          }
          return [be + oe, bn + on, null]
        }
        // der Versatz quer zum Weg an der Stelle s (links positiv): im Bahnhof die Spur des Gleises, sonst ZUG_LINKS, dazu das Ausweichen
        const versatzBei = (s: number, le: number, ln: number) => {
          const [gA, gB] = anteile(s)
          const spur = (gA ? gA * seiteBei(h[j].abk, le, ln) * spurM(h[j].abk, h[j].gleis, spurA!, anfang!) : 0)
            + (gB ? gB * seiteBei(h[j + 1].abk, le, ln) * spurM(h[j + 1].abk, h[j + 1].gleis, spurB!, schluss!) : 0)
          return mass * gross.x * 1000 * (ZUG_MASS_BREITE * ZUG_LINKS * (1 - gA - gB) + ZUG_BREITE * ZUG_SPUR * aus) + spur
        }
        // Lage quer zum Weg als eine Linie für den ganzen Zug (Michael, 2026-11-17: «Die Züge mit den einzelnen Wagen sind manchmal etwas im Zickzack
        // unterwegs … ziemlich geradlinig fahren und wenn sie eine Gleisänderung machen müssen, diese nicht mit scharfen Kurven machen, sondern
        // frühzeitig, vielleicht 100 oder 200 Meter früher»): bisher suchte jedes Wagenende für sich die nächste Gleisachse, zwischen zwei Gleisen sprang
        // es hin und her. Jetzt je ZUG_QUER_RASTER_M Weg die Stelle wie bisher (Achse, Spur im Bahnhof, Gleisfeld), daraus der Abstand quer zum Weg,
        // davon der Median über ±ZUG_QUER_MEDIAN_M (ein einzelner Sprung auf ein Nachbargleis fällt weg) und das Mittel mit Dreiecksgewicht über
        // ±ZUG_QUER_WECHSEL_M (ein Gleiswechsel verteilt sich so über etwa 2 · ZUG_QUER_WECHSEL_M, als S-Kurve); jedes Wagenende liegt auf dieser Linie
        // an seiner Stelle, so folgen die Wagen der Lok wie über eine Weiche; die Höhe der Achse ebenso gemittelt über ±ZUG_QUER_HOEHE_M
        const rohQuer = (k: number): [number, number, number, number] => {
          const schl = `${u.f.id}|${j}|${k}|${Math.round(aus * 20)}|${Math.round(mJeM * 200)}|${vorher ? 1 : 0}${wendet ? 1 : 0}`
          // nach ZUG_QUER_ALT_MS neu: die Gleise eines Bahnhofs (spurM) laden erst nach und nach
          const alt = querCache.get(schl), jetztMs = performance.now()
          if (alt && jetztMs - alt[2] < ZUG_QUER_ALT_MS) return [alt[0], alt[1], alt[3], alt[4]]
          const s0 = k * ZUG_QUER_RASTER_M
          const [pe, pn] = stelle(s0), [pe2, pn2] = stelle(s0 - 10), dl = Math.hypot(pe - pe2, pn - pn2) || 1
          const de = (pe - pe2) / dl, dn = (pn - pn2) / dl, le = -dn, ln = de
          const g = gleisBei(pe, pn, de, dn)
          let be = pe, bn = pn, hg = NaN
          if (g && !g[3]) { be = g[0]; bn = g[1]; hg = g[2] }
          const [gA, gB] = anteile(s0), wv = gA + gB
          be += (pe - be) * wv; bn += (pn - bn) * wv
          const vs = versatzBei(s0, le, ln)
          let [re, rn, rh] = imGleisfeld(be, bn, le * vs, ln * vs, de, dn)
          if (wv > 0.999) { const g2 = gleisBei(re, rn, de, dn, ZUG_GLEIS_EIN_M); if (g2 && !g2[3]) { re = g2[0]; rn = g2[1]; rh = g2[2] } }
          if (rh === null) { const g3 = gleisBei(re, rn, de, dn, ZUG_GLEIS_EIN_M); rh = g3 && !g3[3] ? g3[2] : hg }
          // dazu die Stelle laut Spur vor dem Einrasten und wie weit der Bahnhof gilt
          const r: [number, number, number, number] = [(re - pe) * le + (rn - pn) * ln, rh, (be - pe) * le + (bn - pn) * ln + vs, wv]
          if (querCache.size > 40000) querCache.clear()
          querCache.set(schl, [r[0], r[1], jetztMs, r[2], r[3]])
          return r
        }
        const kMed = Math.round(ZUG_QUER_MEDIAN_M / ZUG_QUER_RASTER_M), kWech = Math.round(ZUG_QUER_WECHSEL_M / ZUG_QUER_RASTER_M), kHoch = Math.round(ZUG_QUER_HOEHE_M / ZUG_QUER_RASTER_M)
        const kLo = Math.floor((sM - zugGanzM * mJeM) / ZUG_QUER_RASTER_M) - 1, kHi = Math.ceil(sM / ZUG_QUER_RASTER_M) + 1
        const roh = new Map<number, [number, number, number, number]>()
        const rohBei = (k: number) => roh.get(k) ?? (roh.set(k, rohQuer(k)), roh.get(k)!)
        const median = new Map<number, number>()
        const medBei = (k: number) => {
          let x = median.get(k)
          if (x === undefined) {
            const l: number[] = []
            for (let i = k - kMed; i <= k + kMed; i++) l.push(rohBei(i)[0])
            l.sort((a, z) => a - z); x = l[l.length >> 1]; median.set(k, x)
          }
          return x
        }
        const kGlatt = kWech
        // auf dem Gleis bleiben: von der Spitze nach hinten läuft die Linie der Achse entlang, auf der sie ist, je ZUG_QUER_RASTER_M in deren eigener
        // Richtung (bis ZUG_GLEIS_SPUR_M daneben gesucht), wie ein Zug dem Gleis folgt; sie wechselt erst, wenn diese mehr als ZUG_GLEIS_BLEIBT_M von
        // der Stelle laut Spur abweicht (im Bahnhof nie). So springt sie nicht zwischen zwei Gleisen hin und her (im Bahnhof Bern liegen die Spuren bis
        // 60 m neben dem Weg, ein fester Abstand quer zu ihm schwenkte bei jeder Ecke des Wegs meterweit aus); danach über ±ZUG_QUER_WECHSEL_M mit
        // Dreiecksgewicht gemittelt: ein Wechsel aufs Nachbargleis wird so eine S-Kurve, auf einem Gleis bleibt die Linie (in Bögen wenig nach innen)
        const linie = new Map<number, [number, number]>()
        const punkt = new Map<number, [number, number]>()
        let c1: [number, number] | null = null, c2: [number, number] | null = null, p1: [number, number] | null = null
        for (let k = kHi + kGlatt; k >= kLo - kGlatt; k--) {
          let sh = 0, wh = 0
          for (let i = -kHoch; i <= kHoch; i++) { const hh = rohBei(k + i)[1]; if (Number.isFinite(hh)) { sh += hh; wh++ } }
          linie.set(k, [0, wh ? sh / wh : NaN])
          const sm0 = k * ZUG_QUER_RASTER_M, [pe, pn] = stelle(sm0), [pe2, pn2] = stelle(sm0 - 10), dl = Math.hypot(pe - pe2, pn - pn2) || 1
          const de = (pe - pe2) / dl, dn = (pn - pn2) / dl, le = -dn, ln = de
          const [, , qW, wv] = rohBei(k), qM = medBei(k)
          let c: [number, number] = [pe + le * qM, pn + ln * qM]
          if (c1 && gleisNetz) {
            // ein Schritt zurück: in der Richtung der Linie (aus den zwei Punkten davor), sonst des Wegs
            let se = p1 ? pe - p1[0] : -de * ZUG_QUER_RASTER_M, sn = p1 ? pn - p1[1] : -dn * ZUG_QUER_RASTER_M
            if (c2) { const l = Math.hypot(c1[0] - c2[0], c1[1] - c2[1]) || 1; se = ((c1[0] - c2[0]) / l) * ZUG_QUER_RASTER_M; sn = ((c1[1] - c2[1]) / l) * ZUG_QUER_RASTER_M }
            const l2 = Math.hypot(se, sn) || 1
            const g = gleisBei(c1[0] + se, c1[1] + sn, -se / l2, -sn / l2, ZUG_GLEIS_SPUR_M)
            if (g && !g[3] && (wv > 0.999 || Math.hypot(g[0] - (pe + le * qW), g[1] - (pn + ln * qW)) <= ZUG_GLEIS_BLEIBT_M)) c = [g[0], g[1]]
          }
          punkt.set(k, c); c2 = c1; c1 = c; p1 = [pe, pn]
        }
        const glattPunkt = new Map<number, [number, number]>()
        for (let k = kLo; k <= kHi; k++) {
          let se = 0, sn = 0, sw = 0
          for (let i = -kGlatt; i <= kGlatt; i++) { const gw = kGlatt + 1 - Math.abs(i), p0 = punkt.get(k + i)!; se += gw * p0[0]; sn += gw * p0[1]; sw += gw }
          glattPunkt.set(k, [se / sw, sn / sw])
        }
        // die Höhe als eine Linie wie die Lage (Michael, 2026-11-17: «Nun gibt es nur noch diese Stufen. Ein Zug wäre nie so. Bitte solche Stufen nie
        // möglich machen»): bisher lag die Mitte jedes Wagens auf der Höhe der Gleisachse (oder über dem Gelände gehoben), seine Neigung kam aber aus
        // einer anderen, gemittelten Höhe; so passten die Enden zweier Wagen bis 10 m nicht aufeinander. Jetzt je Stelle der Linie eine Höhe (Achse,
        // sonst Gelände, nie darunter, unter Decken nicht gehoben), noch einmal über ±ZUG_QUER_HOEHE_M gemittelt, und beide Enden jedes Wagens darauf
        const heben = (g: number, boden: number) => Number.isFinite(boden) && boden - g <= ZUG_UEBER_BODEN_BIS_M ? Math.max(g, boden + ZUG_UEBER_BODEN_M) : g
        const hRoh = new Map<number, number>()
        for (let k = kLo; k <= kHi; k++) {
          const p0 = glattPunkt.get(k)!, g = linie.get(k)![1], boden = bestandHoehe(b, p0[0], p0[1])
          hRoh.set(k, Number.isFinite(g) ? heben(g, boden) : Number.isFinite(boden) ? boden + ZUG_UEBER_BODEN_M : NaN)
        }
        const hLinie = new Map<number, number>()
        for (let k = kLo; k <= kHi; k++) {
          let sh = 0, sw = 0
          for (let i = -kHoch; i <= kHoch; i++) { const x = hRoh.get(Math.max(kLo, Math.min(kHi, k + i)))!; if (Number.isFinite(x)) { const gw = kHoch + 1 - Math.abs(i); sh += gw * x; sw += gw } }
          hLinie.set(k, sw ? sh / sw : NaN)
        }
        // nie steiler als ZUG_NEIGUNG: die Mitte zwischen der oberen und der unteren Hülle mit dieser Steigung (beide sind höchstens so steil, ihre
        // Mitte auch). Vorher wurde jeder Wagen für sich auf ZUG_NEIGUNG begrenzt, wo die Linie steiler war (Decke über den Gleisen, gehobenes Gelände),
        // und seine Enden passten bis 4 m nicht mehr auf die der Nachbarn
        const steil = Math.tan(ZUG_NEIGUNG) * 0.95, hk = [...hLinie.entries()].filter(([, x]) => Number.isFinite(x))
        const lageK = (k: number) => k * ZUG_QUER_RASTER_M
        for (let k = kLo; k <= kHi; k++) {
          if (!hk.length) break
          let oben = Infinity, unten = -Infinity
          for (const [j, x] of hk) { const d = Math.abs(lageK(k) - lageK(j)) * steil; oben = Math.min(oben, x + d); unten = Math.max(unten, x - d) }
          hLinie.set(k, (oben + unten) / 2)
        }
        const aufLinie = (sm: number): [number, number, number] => {
          const kf = sm / ZUG_QUER_RASTER_M, k0 = Math.max(kLo, Math.min(kHi - 1, Math.floor(kf))), t = Math.max(0, Math.min(1, kf - k0))
          const a0 = hLinie.get(k0)!, a1 = hLinie.get(k0 + 1)!, p0 = glattPunkt.get(k0)!, p1 = glattPunkt.get(k0 + 1)!
          const h0 = Number.isFinite(a0) && Number.isFinite(a1) ? a0 + (a1 - a0) * t : Number.isFinite(a0) ? a0 : a1
          const e = p0[0] + (p1[0] - p0[0]) * t, n = p0[1] + (p1[1] - p0[1]) * t
          return [e, n, Number.isFinite(h0) ? h0 : bestandHoehe(b, e, n)]
        }
        if (import.meta.env.VITE_S3D_TEST) { const z = window as unknown as { s3dZugLinie?: unknown[] }; (z.s3dZugLinie ??= []).push({ id: u.f.id, art: st.art, sM: Math.round(sM), ende: Math.round(ende), vorher: !!vorher, kLo, kHi, enden: enden.map((x) => [Math.round(x.s), Math.round(x.er), Math.round(x.nr)]), linie: [...glattPunkt.entries()].map(([k, p0]) => [k, Math.round(p0[0]), Math.round(p0[1]), Math.round(linie.get(k)![0] * 10) / 10]) }); if (z.s3dZugLinie.length > 300) z.s3dZugLinie.shift() }
        const glatt = enden.map((x) => {
          let summe = 0, zahlH = 0
          for (const y of enden) if (Math.abs(y.s - x.s) <= fenster && Number.isFinite(y.h)) { summe += y.h; zahlH++ }
          return zahlH ? summe / zahlH : x.h
        })
        // die Richtung des Wagens davor (nur für die Prüfung in der Testfassung)
        let kR = 0
        for (let w = 0; w <= letzt; w++) {
          const vo = enden[2 * w], hi = enden[2 * w + 1], hv = glatt[2 * w], hh = glatt[2 * w + 1]
          // beide Enden auf derselben Linie, ohne eigenes Einrasten je Wagen: so hängen die Wagen aneinander wie eine Schlange (Michael, 2026-11-17:
          // «Die Wagen sind je nach Bewegung quer miteinander verschoben … Ich denke heit an eine Schlange»; geschoben wurde jeder Wagen für sich bis 2,5 m)
          const [voE, voN, hvG] = aufLinie(vo.s) as [number, number, number | null]
          const [hiE, hiN, hhG] = aufLinie(hi.s) as [number, number, number | null]
          // beide Enden auf der geglätteten Linie: so hängt der Zug zusammen und knickt nur so viel wie sie (vorher hing jeder Wagen am vorderen,
          // mit Grenzen für Knick und Schräge gegen den rohen Weg, das gab an dessen Ecken Knicke)
          if (import.meta.env.VITE_S3D_TEST && w > 0) { const z = window as unknown as { s3dKnick?: number[][] }; const r = Math.atan2(voN - hiN, voE - hiE), d = Math.atan2(Math.sin(r - kR), Math.cos(r - kR)); const mE = (voE + hiE) / 2, mN = (voN + hiN) / 2, ga = gleisBei(mE, mN, Math.cos(r), Math.sin(r), 30); const dr = Math.atan2(vo.nr - hi.nr, vo.er - hi.er), gp = gleisBei(vo.er, vo.nr, Math.cos(dr), Math.sin(dr), 30); (z.s3dKnick ??= []).push([Math.abs(d) * 180 / Math.PI, gp ? Math.hypot(gp[0] - vo.er, gp[1] - vo.nr) : 99, Math.round(mE), ga ? Math.hypot(ga[0] - mE, ga[1] - mN) : 99, st.art === 'halt' ? 1 : 0]) }
          kR = Math.atan2(voN - hiN, voE - hiE)
          const e = (voE + hiE) / 2, n = (voN + hiN) / 2
          if (w === 0) { lokE = e; lokN = n }
          if (import.meta.env.VITE_S3D_TEST) { const z = window as unknown as { s3dMitten?: number[][] }; (z.s3dMitten ??= []).push([u.f.id, w, e, n, voE, voN, hiE, hiN]); if (z.s3dMitten.length > 3000) z.s3dMitten.shift() }
          if (w === letzt) { steuerE = e; steuerN = n }
          // nie unter das gezeichnete Gelände (Michael, 2026-11-10, Wankdorf Ost) und unter Decken auf der Achse (2026-11-13, Bern): siehe hLinie
          const hV = hvG ?? hv, hH = hhG ?? hh
          v.set((e - lage.cE) / 1000, (hV + hH) / 2000 + (hoehe / 2) * gross.y, -(n - lage.cN) / 1000)
          q.setFromAxisAngle(oben, Math.atan2(voE - hiE, -(voN - hiN)))
          const quer = Math.hypot(voE - hiE, voN - hiN)
          neigung.setFromAxisAngle(querAchse, quer > 1 ? -Math.atan2(hV - hH, quer) : 0)
          q.multiply(neigung)
          if (import.meta.env.VITE_S3D_TEST) { const z = window as unknown as { s3dHoehe?: number[][] }; (z.s3dHoehe ??= []).push([u.f.id, w, (hV + hH) / 2, quer > 1 ? Math.atan2(hV - hH, quer) : 0, Math.hypot(voE - hiE, voN - hiN), hV, hH]); if (z.s3dHoehe.length > 3000) z.s3dHoehe.shift() }
          m.compose(v, q, skala)
          // im Tunnel nicht zu sehen, mit seinen Lampen
          // auch wo die Gleisachse laut swissTLM3D im Tunnel liegt, etwa unter einer Überdeckung: swissALTI3D ist dort das Gelände ohne Bauten,
          // auf der Höhe der Gleise, das Luftbild zeigt den Platz darüber (Brünnen Westside)
          const verdeckt = imTunnel((vo.s + hi.s) / 2) || (vo.tunnel && hi.tunnel)
          if (verdeckt) m.makeScale(0, 0, 0)
          ;(mitten[zahl] ??= [])[w] = (mitten[zahl][w] ?? new THREE.Vector3()).copy(v)
          if (w === 0) {
            for (const seite of [-1, 1]) {
              lampeSetzen(ZUG_LAMPEN * zahl + (seite + 1) / 2, seite * ZUG_LAMPE_SEITE * ZUG_BREITE, ZUG_LAMPE_HOEHE * ZUG_HOEHE, ZUG_LOK_M / 2000)
            }
            lampeSetzen(ZUG_LAMPEN * zahl + 2, 0, ZUG_LAMPE_OBEN_HOEHE * ZUG_HOEHE, ZUG_LOK_M / 2000 - ZUG_LAMPE_OBEN_ZURUECK * ZUG_HOEHE)
          } else if (w === letzt) {
            for (const seite of [-1, 1]) {
              lampeSetzen(ZUG_LAMPEN * zahl + 3 + (seite + 1) / 2, seite * ZUG_LAMPE_SEITE * ZUG_BREITE, ZUG_LAMPE_HOEHE * ZUG_HOEHE, -ZUG_WAGEN_M / 2000)
            }
            // am Schluss dieselben drei Lampen wie vorne, nur rot, die obere im Kasten auf dem Dach (Michael, 2026-11-10: «Beim hintersten Wagen soll alles
            // genau gleich sein, ausser dass die Spitze weiss und nicht rot ist und die Lichter rot sind»)
            lampeSetzen(ZUG_LAMPEN * zahl + 5, 0, ZUG_LAMPE_OBEN_HOEHE * ZUG_HOEHE, -(ZUG_WAGEN_M / 2000 - ZUG_LAMPE_OBEN_ZURUECK * ZUG_HOEHE))
          }
          if (w === 0 && verdeckt) {
            m.makeScale(0, 0, 0)
            for (const seite of [0, 1]) stirn.setMatrixAt(2 * zahl + seite, m)
          } else if (w === 0 && fensterNacht.value > 0) {
            // je Lampe ein Kegel vor der Spitze der Lok, drei Loks lang (am Halt kürzer und schwächer), um denselben Versatz nach links,
            // geneigt vom Boden an der Spitze zum Boden vorne
            const halt = st.art === 'halt'
            const lM = ZUG_LOK_M * mJeM, lang0 = (halt ? ZUG_STIRN_HALT_LAENGE : ZUG_STIRN_LAENGE) * lM
            stirnFarbe.setScalar(halt ? ZUG_STIRN_HALT_HELL : 1)
            const [ev, nv] = stelle(sM + lang0)
            const ex = voE - vo.e, nx = voN - vo.n
            const hA = bestandHoehe(b, vo.e, vo.n), hB = bestandHoehe(b, ev, nv)
            const hA2 = Number.isFinite(hA) ? hA : hv, hB2 = Number.isFinite(hB) ? hB : hA2
            const dE = ev - vo.e, dN = nv - vo.n, flach = Math.hypot(dE, dN) || lang0
            stirnQ.setFromAxisAngle(oben, Math.atan2(dE, -dN))
            neigung.setFromAxisAngle(querAchse, -Math.atan2(hB2 - hA2, flach))
            stirnQ.multiply(neigung)
            const zugB = ZUG_BREITE * mass * gross.x
            stirnS.set(0.6 * ZUG_STIRN_BREITE * zugB, 1, Math.hypot(flach, hB2 - hA2) / 1000)
            for (const seite of [-1, 1]) {
              // die Lampe sitzt seite · ZUG_LAMPE_SEITE Zugbreiten neben der Mitte, quer zur Fahrt (rechts von (dE, dN) ist (dN, −dE))
              const quer = (seite * ZUG_LAMPE_SEITE * zugB * 1000) / flach
              stirnV.set((vo.e + ex + dN * quer - lage.cE) / 1000, hA2 / 1000 + hoehe * gross.y * 0.05, -(vo.n + nx - dE * quer - lage.cN) / 1000)
              m.compose(stirnV, stirnQ, stirnS)
              stirn.setMatrixAt(2 * zahl + (seite + 1) / 2, m)
              stirn.setColorAt(2 * zahl + (seite + 1) / 2, stirnFarbe)
            }
            m.compose(v, q, skala)
          }
          if (w === 0) netze.lok.setMatrixAt(zahl, m)
          else if (w === letzt) netze.steuer.setMatrixAt(zahl, m)
          else netze.wagen.setMatrixAt(zahl * (ZUG_WAGEN - 1) + w - 1, m)
          if (tuerAuf > 0 && !verdeckt) {
            const tf = tuerForm[w === letzt ? ZUG_WAGEN : w]
            tf.stellen.forEach((tz, di) => {
              for (const sx of [-1, 1]) {
                if (tuerZahl >= TUEREN_HOECHSTENS) return
                tuerP.set(sx * tf.seite, tf.unterkante, tz).applyMatrix4(m)
                tuerA.set(sx * tf.seite * 2, tf.unterkante, tz).applyMatrix4(m).sub(tuerP)
                tuerA.y = 0
                if (tuerA.lengthSq() < 1e-18) continue
                tuerA.normalize()
                const te = tuerP.x * 1000 + lage.cE, tn = -tuerP.z * 1000 + lage.cN, ae = tuerA.x, an = -tuerA.z
                const sk = `${u.f.id}:${st.i}:${w}:${di}:${sx}`
                let pz = tuerPerron.get(sk)
                if (pz === undefined) { pz = perronBei(perronListe, te + ae * 1.2, tn + an * 1.2); tuerPerron.set(sk, pz) }
                if (pz === null) continue
                tuerM.copy(m).multiply(tuerT.makeTranslation(sx * (tf.seite + blattDick * 0.2), tuerMitteY, tz))
                loecher.setMatrixAt(tuerZahl, tuerM)
                // das Blatt gleitet aussen am Wagen zu seiner Mitte hin
                tuerM.copy(m).multiply(tuerT.makeTranslation(sx * (tf.seite + blattDick * 0.9), tuerMitteY, tz - Math.sign(tz || 1) * tf.b * tuerAuf))
                blaetter.setMatrixAt(tuerZahl, tuerM)
                tuerZahl++
                neueTueren.push({ schluessel: `${u.f.id}:${st.i}:${w}:${di}`, e: te + ae * 0.4, n: tn + an * 0.4, ae, an, z: pz + PERRON_HOEHER_M,
                  offen: tuerAuf, seit: tuerSeit, bis: tuerBis })
              }
            })
          }
        }
        // die Wagen, die einer Hälfte fehlen, unsichtbar
        if (letzt < ZUG_WAGEN) {
          m.makeScale(0, 0, 0)
          for (let w = letzt; w < ZUG_WAGEN; w++) netze.wagen.setMatrixAt(zahl * (ZUG_WAGEN - 1) + w - 1, m)
          mitten[zahl].length = letzt + 1
        }
        gezeichnet[zahl] = u.f
        zugLage.set(u.f.id, { ve: lokE, vn: lokN, he: steuerE, hn: steuerN })
        if (u.f.id === gewaehlt) {
          zeigt = true
          schild.position.set((lokE - lage.cE) / 1000, (glatt[0] + glatt[1]) / 2000 + hoehe * gross.y * 1.6, -(lokN - lage.cN) / 1000)
          linkSetzen((st.art === 'halt' ? u.f.halte[st.i] : u.f.halte[st.i + 1]).abk)
          mitfahrenSetzen(u.f, st)
          // nicht in der Brille: dort führt der Knopf aus der Sitzung, die Brille kennt den Führerstand von Taktland nicht
          const knopf = mitfahrenDa && !k.renderer.xr.isPresenting
          const folgen = k.renderer.xr.isPresenting ? null : verfolgt?.fahrt === u.f.id
          const zeilen = zeilenVon(u.f, st), text = zeilen.join('|') + (knopf ? '|K' : '') + `|F${folgen}`
          if (text !== schildText) { schildText = text; schildMalen(zeilen, knopf, folgen) }
          schildEinpassen(schild, k.renderer, k.kamera)
        }
        zahl++
      }
      gezeichnet.length = zahl
      if (folgt && !k.renderer.xr.isPresenting) {
        const c = zugMitte(gezeichnet.findIndex((f) => f.id === folgt!.r.fahrt))
        if (c) {
          if (!folgt.gesetzt) {
            folgt.gesetzt = true; rueckkehrMerken(null); gewaehlt = folgt.r.fahrt
            k.kamera.position.copy(k.wurzel.localToWorld(c.clone().add(new THREE.Vector3(...folgt.r.versatz))))
          }
          // OrbitControls rechnet den Abstand aus der Lage der Kamera neu: sie bleibt stehen und dreht sich zum Zug
          k.steuerung.target.copy(k.wurzel.localToWorld(c)); k.steuerung.update(); folgt.weg = 0
        } else if (folgt.gesetzt ? ++folgt.weg > RUECKKEHR_WEG_BILDER : performance.now() > (folgt.r.bis ?? 0)) folgt = null
      }
      if (wechsel && !k.renderer.xr.isPresenting) {
        const c = zugMitte(gezeichnet.findIndex((f) => f.id === wechsel!.w.fahrt))
        if (c) {
          gewaehlt = wechsel.w.fahrt
          k.kamera.position.copy(k.wurzel.localToWorld(c.clone().add(new THREE.Vector3(...wechsel.w.versatz))))
          k.steuerung.target.copy(k.wurzel.localToWorld(c.clone())); k.steuerung.update()
          if (wechsel.w.folgt) verfolgt = { fahrt: wechsel.w.fahrt, letzt: null, weg: 0 }
          if (++wechsel.mal >= 12) { stufenWechsel = null; wechsel = null }
        } else if (performance.now() > wechsel.w.bis) wechsel = null
      }
      // ein Tipp daneben schliesst nur das Schild (gewaehlt null), die Kamera folgt weiter (Michael, 2026-11-20)
      if (verfolgt && ((gewaehlt !== null && verfolgt.fahrt !== gewaehlt) || k.renderer.xr.isPresenting)) verfolgt = null
      if (verfolgt) {
        const c = zugMitte(gezeichnet.findIndex((f) => f.id === verfolgt!.fahrt))
        if (c) {
          const w = k.wurzel.localToWorld(c)
          if (verfolgt.letzt) {
            const d = w.clone().sub(verfolgt.letzt)
            k.kamera.position.add(d); k.steuerung.target.add(d); k.steuerung.update()
          } else { k.steuerung.target.copy(w); k.steuerung.update() }
          verfolgt.letzt = w; verfolgt.weg = 0
        } else if (++verfolgt.weg > RUECKKEHR_WEG_BILDER) verfolgt = null
      }
      offeneTueren.current = neueTueren
      for (const x of [loecher, blaetter]) { x.count = tuerZahl; x.instanceMatrix.needsUpdate = true }
      schild.visible = zeigt
      if (!zeigt) { linkSetzen(null); mitfahrenSetzen(null, null) }
      netze.lok.count = zahl; netze.steuer.count = zahl; netze.wagen.count = zahl * (ZUG_WAGEN - 1)
      stirn.visible = fensterNacht.value > 0; stirn.count = stirn.visible ? 2 * zahl : 0; stirn.instanceMatrix.needsUpdate = true
      if (stirn.instanceColor) stirn.instanceColor.needsUpdate = true
      lampen.count = ZUG_LAMPEN * zahl; lampen.instanceMatrix.needsUpdate = true
      stirnStoff.opacity = ZUG_STIRN_HELL * fensterNacht.value
      for (const n of Object.values(netze)) n.instanceMatrix.needsUpdate = true
      // aufleuchten: nur neu färben, wenn sich etwas ändert oder ein Zug leuchtet (die Reihenfolge der Züge wechselt alle 2 s)
      const ziele = zielen()
      if (ziele.size || geleuchtet.size) {
        for (let z = 0; z < zahl; z++) {
          const farbe = ziele.has(gezeichnet[z].id) ? hell : normal
          netze.lok.setColorAt(z, farbe); netze.steuer.setColorAt(z, farbe)
          for (let w = 0; w < ZUG_WAGEN - 1; w++) netze.wagen.setColorAt(z * (ZUG_WAGEN - 1) + w, farbe)
        }
        for (const n of Object.values(netze)) if (n.instanceColor) n.instanceColor.needsUpdate = true
      }
      geleuchtet = ziele
      // zu hören, je näher, desto lauter, mit dem Zuggeräusch von Taktland (zuegeHoeren in src/audio.ts); Abstand und Tempo in Metern der Wirklichkeit
      if (performance.now() >= hoerUm) {
        const jetztH = performance.now(), dtH = (jetztH - hoerLetzt) / 1000
        hoerUm = jetztH + 100; hoerLetzt = jetztH
        const augeLokal = k.wurzel.worldToLocal(auge.clone()), liste: VorbeiZug[] = [], neu = new Map<number, { p: THREE.Vector3; d: number }>()
        // der Abstand fürs Ohr nach dem Blick (Michael, 2026-11-06: «Ich höre die Züge noch immer nicht»: aus 1 bis 4 km Abstand der Kamera
        // blieb es bei der leisen Ferne): wie weit die Kamera vom Punkt ist, den sie anschaut, gilt als ZUG_HOEREN_BLICK_M; in der Brille der
        // Abstand zur Mitte des Modells
        const blickM = 1000 * (k.renderer.xr.isPresenting ? abstand : k.kamera.position.distanceTo(k.steuerung.target) / Math.max(1e-9, k.wurzel.scale.x))
        const ohr = ZUG_HOEREN_BLICK_M / Math.max(ZUG_HOEREN_BLICK_M, blickM)
        // in der Brille der Abstand des Kopfs zum Zug in Metern des Raums, mal ZUG_HOEREN_BRILLE: wer mit dem Kopf nah an einen Zug geht,
        // hört ihn laut, weiter weg leiser bis still (Michael, 2026-11-09: «Wenn ich mit dem Kopf in die Nähe gehe eines Zuges … das gleiche
        // Geräusch, wie wenn ich im Führerstand sitze … wenn ich mich entferne, soll es auch wieder leiser sein, bis zum Verstummen»)
        const brille = k.renderer.xr.isPresenting, welt = new THREE.Vector3()
        for (let z = 0; z < zahl; z++) {
          const p = mitten[z]?.[0]
          if (!p) continue
          const d = p.distanceTo(augeLokal) * 1000, alt = hoerAlt.get(gezeichnet[z].id)
          neu.set(gezeichnet[z].id, { p: p.clone(), d })
          if (d > 50_000) continue
          const tempo = alt && dtH > 0 && dtH < 1 ? (alt.p.distanceTo(p) * 1000) / dtH : 0
          const abstandM = brille ? k.wurzel.localToWorld(welt.copy(p)).distanceTo(auge) * (stehenAn ? 1 : ZUG_HOEREN_BRILLE) : d * ohr
          liste.push({ abstandM, tempoMs: tempo })
          // Pfiff 5 s vor der Abfahrt laut Fahrplan (Michael, 2026-11-11: «Pfeife 5 sek vor Zugabfahrt»): die Zeit bis zur Abfahrt am Halt fällt unter
          // PFIFF_VOR_S (nur wenn die Zeit von selbst läuft, nicht bei einer Zeitreise)
          const fz = gezeichnet[z], stJ = zugStelle(fz, jetzt.tag, jetzt.minuten)
          let bisAb = Infinity
          if (stJ?.art === 'halt' && stJ.i < fz.halte.length - 1) {
            const [an, ab] = haltZeiten(fz, stJ.i), mm = jetzt.minuten >= an - 1e-6 && jetzt.minuten <= ab + 1e-6 ? jetzt.minuten : jetzt.minuten + 1440
            bisAb = (ab - mm) * 60
          }
          const vorher = haltVorher.get(fz.id) ?? Infinity
          if (vorher > PFIFF_VOR_S && bisAb <= PFIFF_VOR_S && bisAb > 0 && Math.abs(jetzt.minuten - pfiffMinute) < 0.2 && abstandM < PFIFF_BIS_M) pfiffAbstand = Math.min(pfiffAbstand, abstandM)
          haltNeu.set(fz.id, bisAb)
        }
        hoerAlt = neu
        haltVorher = haltNeu; haltNeu = new Map()
        pfiffMinute = jetzt.minuten
        // zu hören nur in den Feldern von 4 km und 1 km (Michael, 2026-11-16: «schon in einer mittleren Zoom-Stufe einen Zug höre, als wäre er
        // gleich vor mir. Die Züge sollte man erst bei der vorletzten und letzten Stufe hören»)
        if (ZUG_HOEREN_STUFEN.includes(stufe)) {
          if (pfiffAbstand < PFIFF_BIS_M) abfahrtsPfiff((1 - pfiffAbstand / PFIFF_BIS_M) ** 2)
          zuegeHoeren(liste, brille)
        } else zuegeHoerenAus()
        pfiffAbstand = Infinity
        if (import.meta.env.VITE_S3D_TEST) (window as unknown as { s3dHoeren: unknown }).s3dHoeren = { liste: liste.slice().sort((x, y) => x.abstandM - y.abstandM).slice(0, 3), ohr, blickM, zahl, zuege: mitten.slice(0, zahl).map((m) => { const l = k.wurzel.userData.lage as { cE: number; cN: number }; return [l.cE + m[0].x * 1000, l.cN - m[0].z * 1000, m[0].y * 1000] }) }
      }
    }
    let hoerUm = 0, hoerLetzt = performance.now(), hoerAlt = new Map<number, { p: THREE.Vector3; d: number }>()
    let haltVorher = new Map<number, number>(), haltNeu = new Map<number, number>(), pfiffMinute = NaN, pfiffAbstand = Infinity
    const gerechnet = new Set<string>()
    k.jeBild.push(schritt)
    return () => {
      weg = true
      zuegeHoerenAus()
      k.steuerung.removeEventListener('start', folgenLos); zugBlickRef.current = null; zugJetzt = null
      const i = k.jeBild.indexOf(schritt); if (i >= 0) k.jeBild.splice(i, 1)
      k.wurzel.remove(gruppe); stoff.dispose(); schild.material.map?.dispose(); schild.material.dispose()
      stirnStoff.map?.dispose(); stirnStoff.dispose(); stirnGeo.dispose(); stirn.dispose(); lampenGeo.dispose(); lampenStoff.dispose(); lampen.dispose()
      k.renderer.domElement.removeEventListener('pointermove', mausZiel); k.renderer.domElement.removeEventListener('pointerleave', mausWeg)
      for (const n of Object.values(netze)) { n.geometry.dispose(); n.dispose() }
      lochGeo.dispose(); blattGeo.dispose(); lochStoff.dispose(); blattStoff.dispose(); loecher.dispose(); blaetter.dispose()
      offeneTueren.current = []
    }
  }, [zuege, b, stufe, knoepfe])
  // in der Region (16 km) die Züge als leuchtende Punkte (seit 2026-12-08, Michael: «Auf dieser Stufe sieht man die Züge nicht. Kann man aber einen
  // Hinweis anzeigen wo einer ist?»): wo jeder Zug laut Fahrplan gerade ist, auf seinem Weg im Netz, jede Sekunde neu, immer gleich gross auf dem
  // Bildschirm und durch Berge sichtbar; Gestalt und Grösse gewählt; in die Stufe 4 km taucht man mit dem km-Knopf um die Mitte des Blicks ein
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!k || !lage || !zuege || stufe !== 'region') return
    let weg = false
    // drei Arten (seit 2026-12-08, Michael: «verspätete Züge orange kennzeichnen und ausgefallene nur einen roten Kreis innen transparent»): grün nach
    // Fahrplan oder pünktlich, orange ab VERSPAETET_AB_MIN Minuten Verspätung laut Echtzeit, ausgefallen ein roter Ring dort, wo er laut Fahrplan wäre
    const VERSPAETET_AB_MIN = 3
    const art = (fuellung: string | null) => {
      const leinwand = document.createElement('canvas'); leinwand.width = leinwand.height = 64
      const g = leinwand.getContext('2d')!
      if (fuellung) {
        g.beginPath(); g.arc(32, 32, 26, 0, 2 * Math.PI); g.fillStyle = '#ffffff'; g.fill()
        g.beginPath(); g.arc(32, 32, 19, 0, 2 * Math.PI); g.fillStyle = fuellung; g.fill()
      } else {
        g.beginPath(); g.arc(32, 32, 22, 0, 2 * Math.PI); g.lineWidth = 7; g.strokeStyle = '#d0103a'; g.stroke()
      }
      const bild = new THREE.CanvasTexture(leinwand); bild.colorSpace = THREE.SRGBColorSpace
      const stoff = new THREE.PointsMaterial({ map: bild, size: 15, sizeAttenuation: false, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })
      const geo = new THREE.BufferGeometry()
      const punkte = new THREE.Points(geo, stoff)
      punkte.name = 'zugpunkte'; punkte.renderOrder = 20; punkte.frustumCulled = false
      k.wurzel.add(punkte)
      return { punkte, geo, stoff, bild, p: [] as number[] }
    }
    // pünktlich grün (seit 2026-12-08, Michael: «Die "normalen" bitte grün»; Grün gewählt)
    const arten = { normal: art('#1f9d4c'), spaet: art('#f08a00'), aus: art(null) }
    const rand = [...b.teile.values()].map((t) => t.rahmen)
    const e0 = Math.min(...rand.map((x) => x.e0)), e1 = Math.max(...rand.map((x) => x.e0 + x.b))
    const n0 = Math.min(...rand.map((x) => x.n1 - x.h)), n1 = Math.max(...rand.map((x) => x.n1))
    let uhr = 0, echtUhr = 0
    void (async () => {
      const ix = await zugIndexLaden().catch(() => null)
      if (!ix || weg) return
      const [liste, zn] = await Promise.all([zuegeLaden(ix, e0, n0, e1, n1).catch(() => [] as ZugFahrt[]), zugNetzLaden().catch(() => null)])
      if (!zn || weg) return
      const setzen = () => {
        const { tag, minuten } = jetztImFahrplan(ix)
        for (const a of Object.values(arten)) a.p = []
        for (const f0 of liste) {
          let f = f0, st = zugStelle(f, tag, minuten), wohin = arten.normal
          // ausgefallen: wo er laut Fahrplan wäre, ohne die Echtzeit gerechnet
          if (!st && f0.echt) { const ohne = { ...f0, echt: undefined }; const s0 = zugStelle(ohne, tag, minuten); if (s0 && f0.echt.get(s0.tag)?.ausfall) { f = ohne; st = s0; wohin = arten.aus } }
          if (!st) continue
          if (wohin !== arten.aus) {
            const v = st.art === 'halt' ? haltVerspaetung(f, st.i, st.tag, true) : haltVerspaetung(f, st.i + 1, st.tag)
            if (v !== null && v >= VERSPAETET_AB_MIN) wohin = arten.spaet
          }
          const i = st.art === 'halt' ? Math.min(st.i, f.halte.length - 2) : st.i
          const w = i >= 0 && f.halte[i + 1] ? zn.weg(f.halte[i].abk, f.halte[i + 1].abk) : null
          if (!w) continue
          const ende = wegEnde(w)
          const sm = st.art === 'fahrt' ? wegStelle(st, ende) : st.i >= f.halte.length - 1 ? ende : 0
          const q = lageBei(w, sm), [e, n] = lv95(q.lat, q.lon)
          if (e < e0 || e > e1 || n < n0 || n > n1) continue
          wohin.p.push((e - lage.cE) / 1000, bestandHoehe(b, e, n) / 1000 + 0.02, -(n - lage.cN) / 1000)
        }
        for (const a of Object.values(arten)) { a.geo.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); a.geo.computeBoundingSphere() }
      }
      setzen()
      uhr = window.setInterval(setzen, 1000)
      // Verspätungen und Ausfälle in Echtzeit wie bei den Zügen in 4 km und 1 km (src/echtzeit.ts, ECHTZEIT_ALLE_MS), solange die Seite sichtbar ist
      // (Michael, 2026-12-08: «Werden Livezeiten auch hier berücksichtigt und angezeigt?»)
      const echtzeit = async () => {
        if (weg) return
        if (document.visibilityState === 'visible') {
          const jetzt = jetztImFahrplan(ix, new Date())
          await echtzeitHolen(ix, liste.filter((f) => zugStelle(f, jetzt.tag, jetzt.minuten) || zugStelle(f, jetzt.tag, jetzt.minuten + 60))).catch(() => {})
          if (!weg) setzen()
        }
        if (!weg) echtUhr = window.setTimeout(() => void echtzeit(), ECHTZEIT_ALLE_MS)
      }
      void echtzeit()
    })()
    return () => {
      weg = true; window.clearInterval(uhr); window.clearTimeout(echtUhr)
      for (const a of Object.values(arten)) { k.wurzel.remove(a.punkte); a.geo.dispose(); a.stoff.dispose(); a.bild.dispose() }
    }
  }, [zuege, b, stufe])
  // Geräusche der Umgebung in den Feldern von 4 km und 1 km (Michael, 2026-11-09: «Wenn ich in der Stadt bin, möchte ich ein Stadtgeräusch hören …
  // Wenn ich auf dem Land bin, dürfen saisonale Geräusche erklingen … Wenn ich einen Fluss vor mir habe, ein Flussgeräusch»): wo man hinhört (in der
  // Brille unter dem Kopf, sonst die Mitte des Blicks), wie viel Siedlung dort liegt (swissTLMRegio, data/bodenbedeckung.json) und wie nah ein Fluss
  // (data/kartengrund.json); die Geräusche selbst erfunden (umgebungHoeren in src/audio.ts)
  const standRef = useRef(stand)
  standRef.current = stand
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!k || !lage || !zusatz || (stufe !== 'region' && stufe !== 'ort' && stufe !== 'nah')) { umgebungHoerenAus(); return }
    let weg = false
    const teile = [...b.teile.values()].map((t) => t.rahmen)
    const e0 = Math.min(...teile.map((x) => x.e0)) - UMGEBUNG_RAND_M, e1 = Math.max(...teile.map((x) => x.e0 + x.b)) + UMGEBUNG_RAND_M
    const n0 = Math.min(...teile.map((x) => x.n1 - x.h)) - UMGEBUNG_RAND_M, n1 = Math.max(...teile.map((x) => x.n1)) + UMGEBUNG_RAND_M
    // ein Ring oder eine Linie, deren Umriss den Kasten berührt (eine grosse Siedlung hat oft keinen Punkt darin)
    const imKasten = (q: Array<[number, number]>) => {
      let a0 = Infinity, a1 = -Infinity, c0 = Infinity, c1 = -Infinity
      for (const [e, n] of q) { a0 = Math.min(a0, e); a1 = Math.max(a1, e); c0 = Math.min(c0, n); c1 = Math.max(c1, n) }
      return a1 > e0 && a0 < e1 && c1 > n0 && c0 < n1
    }
    const linie = (z: { start: [number, number]; d: number[] }, faktor: number) => {
      let [la, lo] = z.start
      const p: Array<[number, number]> = [lv95(la / faktor, lo / faktor) as [number, number]]
      for (let i = 0; i + 1 < z.d.length; i += 2) { la += z.d[i]; lo += z.d[i + 1]; p.push(lv95(la / faktor, lo / faktor) as [number, number]) }
      return p
    }
    const fluesse = (zusatz.fluesse ?? []).map((f) => linie(f, 1e5)).filter(imKasten)
    // Seen ab UMGEBUNG_SEE_KM2 (Fläche aus dem Umriss laut swissTLMRegio, ohne Inseln) für die Möwen (Michael, 2026-11-10: «Nur bei Seen ab 15km2»)
    const flaeche = (q: Array<[number, number]>) => { let s = 0; for (let i = 0, j = q.length - 1; i < q.length; j = i++) s += (q[j][0] + q[i][0]) * (q[j][1] - q[i][1]); return Math.abs(s) / 2 }
    const grosseSeen = zusatz.seen.seen.map((x) => x.ringe.map((r) => linie(r, 1e5)))
      .filter((ringe) => ringe.length && imKasten(ringe[0]) && flaeche(ringe[0]) - ringe.slice(1).reduce((a, q) => a + flaeche(q), 0) >= UMGEBUNG_SEE_KM2 * 1e6)
    let siedlung: Array<Array<[number, number]>> = []
    // Kirchen (swissTLMRegio, data/kirchen.json) im Kasten, für die Glocken
    let kirchen: number[] = []
    holen<{ kirchen: number[] }>('data/kirchen.json').then((d) => {
      if (weg) return
      let ke = 0, kn = 0
      const da: number[] = []
      for (let i = 0; i + 1 < d.kirchen.length; i += 2) {
        ke += d.kirchen[i]; kn += d.kirchen[i + 1]
        if (ke > e0 - KIRCHE_BIS_M && ke < e1 + KIRCHE_BIS_M && kn > n0 - KIRCHE_BIS_M && kn < n1 + KIRCHE_BIS_M) da.push(ke, kn)
      }
      kirchen = da
    }).catch(() => {})
    const kircheBei = (e: number, n: number) => {
      let d = Infinity
      for (let i = 0; i < kirchen.length; i += 2) d = Math.min(d, Math.hypot(kirchen[i] - e, kirchen[i + 1] - n))
      return Math.max(0, Math.min(1, (KIRCHE_BIS_M - d) / (KIRCHE_BIS_M - KIRCHE_VOLL_M)))
    }
    bodenbedeckungLaden().then((d) => { if (!weg) siedlung = d.siedlung.map((r) => linie(r, d.faktor)).filter(imKasten) }).catch(() => {})
    const drinnen = (ring: Array<[number, number]>, e: number, n: number) => {
      let innen = false
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [ae, an] = ring[i], [ce, cn] = ring[j]
        if (an > n !== cn > n && e < ((ce - ae) * (n - an)) / (cn - an) + ae) innen = !innen
      }
      return innen
    }
    // Siedlung: Anteil von 3 × 3 Punkten um die Stelle, Löcher sind eigene Ringe (gerade/ungerade)
    const stadtBei = (e: number, n: number) => {
      let z = 0
      for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
        let innen = false
        for (const r of siedlung) if (drinnen(r, e + a * UMGEBUNG_STADT_SCHRITT_M, n + c * UMGEBUNG_STADT_SCHRITT_M)) innen = !innen
        if (innen) z++
      }
      return z / 9
    }
    // Siedlung weiter weg (Michael, 2026-11-09: «Stadtrauschen hört man teilweise kilometerweit»): 5 × 5 Punkte im Abstand von UMGEBUNG_STADT_FERN_SCHRITT_M
    const stadtFernBei = (e: number, n: number) => {
      let z = 0
      for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) {
        let innen = false
        for (const r of siedlung) if (drinnen(r, e + a * UMGEBUNG_STADT_FERN_SCHRITT_M, n + c * UMGEBUNG_STADT_FERN_SCHRITT_M)) innen = !innen
        if (innen) z++
      }
      return z / 25
    }
    // im See voll, am Ufer voll bis UMGEBUNG_SEE_VOLL_M, still ab UMGEBUNG_SEE_BIS_M
    const seeBei = (e: number, n: number) => {
      let best = 0
      for (const [aussen] of grosseSeen) {
        if (drinnen(aussen, e, n)) return 1
        let d = Infinity
        for (let i = 1; i < aussen.length; i++) {
          const [ae, an] = aussen[i - 1], [ce, cn] = aussen[i], dx = ce - ae, dy = cn - an, l2 = dx * dx + dy * dy
          const t = l2 ? Math.max(0, Math.min(1, ((e - ae) * dx + (n - an) * dy) / l2)) : 0
          d = Math.min(d, Math.hypot(e - ae - t * dx, n - an - t * dy))
        }
        best = Math.max(best, Math.max(0, Math.min(1, (UMGEBUNG_SEE_BIS_M - d) / (UMGEBUNG_SEE_BIS_M - UMGEBUNG_SEE_VOLL_M))))
      }
      return best
    }
    const flussBei = (e: number, n: number) => {
      let d = Infinity
      for (const q of fluesse) for (let i = 1; i < q.length; i++) {
        const [ae, an] = q[i - 1], [ce, cn] = q[i], dx = ce - ae, dy = cn - an, l2 = dx * dx + dy * dy
        const t = l2 ? Math.max(0, Math.min(1, ((e - ae) * dx + (n - an) * dy) / l2)) : 0
        d = Math.min(d, Math.hypot(e - ae - t * dx, n - an - t * dy))
      }
      return Math.max(0, Math.min(1, (UMGEBUNG_FLUSS_BIS_M - d) / (UMGEBUNG_FLUSS_BIS_M - UMGEBUNG_FLUSS_VOLL_M)))
    }
    // das Propellerflugzeug zu sehen, solange es erklingt (Flugzeug.ts; Michael, 2026-11-10: «kannst du ein Flugzeug einblenden (Propellermodell)
    // wenn eines erklingt?»): in FLUGZEUG_HOEHE_M über dem Gelände der Hörstelle, in einer zufälligen Richtung, am nächsten bei ihr, wenn die
    // Aufnahme am lautesten ist; aus der Ferne grösser, damit man es sieht (wie die Züge); nur über dem Modell
    const hoerStelle = { e: NaN, n: NaN, blickM: 0 }
    const flieger: Array<{ gruppe: THREE.Group; blatt: THREE.Mesh; t0: number; e: number; n: number; z: number; de: number; dn: number; mass: number
      dauer: number; spitze: number; ms: number; heli: boolean }> = []
    const form = flugzeugForm(), heliForm = helikopterForm(), fliegerStoff = new THREE.MeshLambertMaterial({ vertexColors: true })
    const zeigen = (inS: number, heli: boolean) => {
      if (weg || !Number.isFinite(hoerStelle.e)) return
      const w = Math.random() * Math.PI * 2, de = Math.cos(w), dn = Math.sin(w)
      const boden = bestandHoehe(b, hoerStelle.e, hoerStelle.n)
      const gruppe = new THREE.Group()
      gruppe.name = 'flugzeug'
      gruppe.userData.bleibt = true
      const f = heli ? heliForm : form
      const rumpf = new THREE.Mesh(f.rumpf, fliegerStoff); rumpf.castShadow = true
      const blatt = new THREE.Mesh(f.propeller, fliegerStoff)
      if (heli) blatt.position.y = f.propellerZ; else blatt.position.z = f.propellerZ
      gruppe.add(rumpf, blatt)
      gruppe.rotation.y = Math.atan2(de, -dn)
      const brille = k.renderer.xr.isPresenting
      const mass = brille ? 3 : Math.max(1, (hoerStelle.blickM * 0.02) / 8)
      gruppe.scale.setScalar(mass)
      gruppe.visible = false
      k.wurzel.add(gruppe)
      flieger.push({ gruppe, blatt, t0: performance.now() / 1000 + inS, e: hoerStelle.e, n: hoerStelle.n,
        z: (Number.isFinite(boden) ? boden : 500) + (heli ? HELIKOPTER_HOEHE_M : FLUGZEUG_HOEHE_M), de, dn, mass,
        dauer: heli ? HELIKOPTER_DAUER_S : FLUGZEUG_DAUER_S, spitze: heli ? HELIKOPTER_SPITZE_S : FLUGZEUG_SPITZE_S, ms: heli ? HELIKOPTER_MS : FLUGZEUG_MS, heli })
    }
    propellerZeigen.bei = (inS) => zeigen(inS, false)
    helikopterZeigen.bei = (inS) => zeigen(inS, true)
    const fliegen = () => {
      const jetzt = performance.now() / 1000
      for (let i = flieger.length - 1; i >= 0; i--) {
        const f = flieger[i], t = jetzt - f.t0
        if (t > f.dauer) { f.gruppe.removeFromParent(); flieger.splice(i, 1); continue }
        const s = (t - f.spitze) * f.ms, e = f.e + f.de * s, n = f.n + f.dn * s
        f.gruppe.visible = t >= 0 && e > e0 && e < e1 && n > n0 && n < n1
        f.gruppe.position.set((e - lage.cE) / 1000, f.z / 1000, -(n - lage.cN) / 1000)
        if (f.heli) f.blatt.rotation.y = jetzt * 30; else f.blatt.rotation.z = jetzt * 60
      }
    }
    k.jeBild.push(fliegen)
    if (import.meta.env.VITE_S3D_TEST) (window as unknown as { s3dFlieger: (heli?: boolean) => void }).s3dFlieger = (heli = false) => zeigen(-(heli ? HELIKOPTER_SPITZE_S : FLUGZEUG_SPITZE_S) + 2, heli)
    const p = new THREE.Vector3(), boden = new THREE.Vector3()
    const uhr = window.setInterval(() => {
      if (weg) return
      const brille = k.renderer.xr.isPresenting
      let nah: number, nahStadt: number
      if (brille) {
        // in der Brille: der Kopf über dem Modell; je näher am Gelände unter ihm, desto lauter
        k.renderer.xr.getCamera().getWorldPosition(p)
        k.wurzel.worldToLocal(p)
        const e = lage.cE + p.x * 1000, n = lage.cN - p.z * 1000
        boden.set(p.x, bestandHoehe(b, e, n) / 1000, p.z)
        k.wurzel.localToWorld(boden)
        const kopf = k.renderer.xr.getCamera().getWorldPosition(new THREE.Vector3())
        const d = kopf.distanceTo(boden)
        nah = Math.max(0, Math.min(1, (UMGEBUNG_BRILLE_BIS_M - d) / (UMGEBUNG_BRILLE_BIS_M - UMGEBUNG_BRILLE_VOLL_M)))
        nahStadt = Math.max(0, Math.min(1, (UMGEBUNG_STADT_BRILLE_BIS_M - d) / (UMGEBUNG_STADT_BRILLE_BIS_M - UMGEBUNG_BRILLE_VOLL_M)))
        // auf Augenhöhe steht man mitten drin
        if (stehenAn) nah = nahStadt = 1
      } else {
        p.copy(k.steuerung.target)
        k.wurzel.worldToLocal(p)
        const blickM = (1000 * k.kamera.position.distanceTo(k.steuerung.target)) / Math.max(1e-9, k.wurzel.scale.x)
        nah = Math.max(0, Math.min(1, (UMGEBUNG_BLICK_BIS_M - blickM) / (UMGEBUNG_BLICK_BIS_M - UMGEBUNG_BLICK_VOLL_M)))
        nahStadt = Math.max(0, Math.min(1, (UMGEBUNG_STADT_BLICK_BIS_M - blickM) / (UMGEBUNG_STADT_BLICK_BIS_M - UMGEBUNG_STADT_BLICK_VOLL_M)))
      }
      const e = lage.cE + p.x * 1000, n = lage.cN - p.z * 1000
      if (e < e0 || e > e1 || n < n0 || n > n1) nah = nahStadt = 0
      hoerStelle.e = e; hoerStelle.n = n
      hoerStelle.blickM = brille ? 0 : (1000 * k.kamera.position.distanceTo(k.steuerung.target)) / Math.max(1e-9, k.wurzel.scale.x)
      const zeit = standRef.current?.zeit ?? new Date()
      // Stunde und Monat in Schweizer Zeit
      const zt = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', hour: 'numeric', hourCycle: 'h23', month: 'numeric' }).formatToParts(zeit)
      const teil = (art: string) => Number(zt.find((x) => x.type === art)?.value ?? NaN)
      const u = nahStadt > 0 ? { stadt: nah > 0 ? stadtBei(e, n) : 0, stadtFern: stadtFernBei(e, n), nahStadt, fluss: nah > 0 ? flussBei(e, n) : 0, see: nah > 0 ? seeBei(e, n) : 0, nah, stunde: teil('hour'), monat: teil('month'), hoehe: bestandHoehe(b, e, n), kirche: kircheBei(e, n) * nahStadt, zeitMs: zeit.getTime() } : null
      if (import.meta.env.VITE_S3D_TEST) (window as unknown as { s3dUmgebung: unknown }).s3dUmgebung = { ...u, e, n, siedlung: siedlung.length, fluesse: fluesse.length }
      umgebungHoeren(u)
    }, 500)
    return () => {
      weg = true; window.clearInterval(uhr); umgebungHoerenAus()
      propellerZeigen.bei = null; helikopterZeigen.bei = null
      const i = k.jeBild.indexOf(fliegen); if (i >= 0) k.jeBild.splice(i, 1)
      for (const f of flieger) f.gruppe.removeFromParent()
      for (const x of [form, heliForm]) { x.rumpf.dispose(); x.propeller.dispose() }
      fliegerStoff.dispose()
    }
  }, [b, stufe, zusatz])
  // Schiffe laut Fahrplan (Michael, 2026-10-28: «Ja gern, tolle Idee»), auf 3dland.ch und in Taktland: auf den Kurslinien von swissTLMRegio
  // zwischen den Ländten, wo sie laut Fahrplan jetzt sind (zugStelle wie bei den Zügen); ein Tipp zeigt ein Schild
  const [schiffZeile, setSchiffZeile] = useState<string | null>(null)
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    const W = k?.wurzel.userData.weiteKm as number | undefined
    if (!k || !lage || !W || !schiffe || grob(stufe)) { setSchiffZeile(null); return }
    let weg = false
    const gruppe = new THREE.Group()
    gruppe.name = 'schiffe'
    gruppe.userData.bleibt = true
    k.wurzel.add(gruppe)
    // ein Schiff SCHIFF_M lang, in der Region etwas länger, damit man es sieht; die Form gewählt (SchiffForm.ts)
    const laenge = Math.max(SCHIFF_M / 1000, W * 0.01), mass = laenge / (SCHIFF_M / 1000)
    const stoff = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
    const netz = new THREE.InstancedMesh(schiffForm(), stoff, SCHIFFE_HOECHSTENS)
    netz.count = 0; netz.castShadow = true; netz.frustumCulled = false
    const normal = new THREE.Color(1, 1, 1), hell = new THREE.Color(...ZUG_ZIEL_HELL)
    for (let i = 0; i < SCHIFFE_HOECHSTENS; i++) netz.setColorAt(i, normal)
    gruppe.add(netz)
    const schild = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, sizeAttenuation: false }))
    schild.center.set(0.5, 0); schild.renderOrder = 6; schild.visible = false
    gruppe.add(schild)
    const schildMalen = (zeilen: string[]) => {
      const c = document.createElement('canvas'), x = c.getContext('2d')!
      const px = 26, klein = 21, fett = `bold ${px}px Helvetica, system-ui, sans-serif`, duenn = `normal ${klein}px Helvetica, system-ui, sans-serif`
      x.font = fett; let breit = x.measureText(zeilen[0]).width
      x.font = duenn; for (const z of zeilen.slice(1)) breit = Math.max(breit, x.measureText(z).width)
      c.width = Math.ceil(breit) + 20; c.height = px + 16 + (zeilen.length - 1) * (klein + 6)
      x.fillStyle = ORT_GRAU; x.beginPath(); x.roundRect(0, 0, c.width, c.height, SCHILD_RUND_PX); x.fill()
      x.fillStyle = '#ffffff'; x.font = fett; x.fillText(zeilen[0], 10, px + 4)
      x.font = duenn; zeilen.slice(1).forEach((z, i) => x.fillText(z, 10, px + 8 + (i + 1) * (klein + 6)))
      schild.material.map?.dispose()
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
      schild.material.map = t; schild.material.needsUpdate = true
      schild.userData = { b: c.width * 0.00085, h: c.height * 0.00085, verhaeltnis: c.width / c.height, brilleM: 0.03 }
      if (!k.renderer.xr.isPresenting) schild.scale.set(schild.userData.b, schild.userData.h, 1)
    }
    const uhr = (min: number | null) => {
      if (min === null) return ''
      const m = ((Math.round(min) % 1440) + 1440) % 1440
      return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
    }
    let daten: Schiffe | null = null, unterwegs: Array<{ f: ZugFahrt; st: ZugStelle }> = [], neuUm = 0
    let gezeichnet: ZugFahrt[] = [], gewaehlt: number | null = null, schildText = ''
    const mitten: THREE.Vector3[] = []
    const zeilenVon = (f: ZugFahrt, st: ZugStelle): string[] => {
      const name = (i: string) => daten?.laendten[Number(i)]?.name ?? i
      const h = f.halte, halt = st.art === 'halt' ? h[st.i] : h[st.i + 1]
      const titel = `${f.gattung === 'FAE' ? tr('Fähre') : tr('Schiff')} ${f.nummer}`.trim()
      const zweite = st.art === 'halt'
        ? (st.i === h.length - 1 ? tr('in {halt}, an {an}', { halt: name(halt.abk), an: uhr(halt.an) }) : st.i === 0 ? tr('in {halt}, ab {ab}', { halt: name(halt.abk), ab: uhr(halt.ab) })
          : tr('in {halt}, an {an}, ab {ab}', { halt: name(halt.abk), an: uhr(halt.an), ab: uhr(halt.ab) }))
        : tr('nächster Halt {halt}, an {an}', { halt: name(halt.abk), an: uhr(halt.an ?? halt.ab) })
      return [tr('{titel} nach {ziel}', { titel, ziel: f.ziel }), zweite, tr('laut Fahrplan')]
    }
    const finden = (r: THREE.Ray, grenze: number) => {
      let best = -1, bestWinkel = grenze
      const w = new THREE.Vector3(), zu = new THREE.Vector3()
      mitten.forEach((p, i) => {
        if (i >= gezeichnet.length) return
        w.copy(p); k.wurzel.localToWorld(w)
        zu.copy(w).sub(r.origin)
        if (zu.lengthSq() < 1e-18 || zu.dot(r.direction) <= 0) return
        const winkel = zu.angleTo(r.direction)
        if (winkel < bestWinkel) { bestWinkel = winkel; best = i }
      })
      return best
    }
    const waehlen = (f: ZugFahrt | undefined) => {
      if (!f) return false
      gewaehlt = gewaehlt === f.id ? null : f.id
      knopfTon(gewaehlt !== null)
      return true
    }
    gruppe.userData.wahl = (o: THREE.Object3D, i: number) => o === netz && waehlen(gezeichnet[i])
    gruppe.userData.nahe = (r: THREE.Ray, grenze: number) => waehlen(gezeichnet[finden(r, grenze)])
    gruppe.userData.abwahl = () => { gewaehlt = null }
    let maus: THREE.Vector2 | null = null
    const mausZiel = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') return
      const r = k.renderer.domElement.getBoundingClientRect()
      maus = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1)
    }
    const mausWeg = () => { maus = null }
    k.renderer.domElement.addEventListener('pointermove', mausZiel)
    k.renderer.domElement.addEventListener('pointerleave', mausWeg)
    const zielStrahl = new THREE.Raycaster(), handDreh = new THREE.Matrix4()
    let geleuchtet = new Set<number>()
    const zielen = () => {
      const ziele = new Set<number>()
      if (k.renderer.xr.isPresenting) {
        for (const i of [0, 1]) {
          const c = k.renderer.xr.getController(i)
          if (!c.visible) continue
          zielStrahl.ray.origin.setFromMatrixPosition(c.matrixWorld)
          zielStrahl.ray.direction.set(0, 0, -1).applyMatrix4(handDreh.extractRotation(c.matrixWorld))
          const z = finden(zielStrahl.ray, ZUG_TIPP_WINKEL_BRILLE)
          if (z >= 0) ziele.add(gezeichnet[z].id)
        }
      } else if (maus) {
        zielStrahl.setFromCamera(maus, k.kamera)
        const z = finden(zielStrahl.ray, ZUG_TIPP_WINKEL)
        if (z >= 0) ziele.add(gezeichnet[z].id)
      }
      return ziele
    }
    const teile = [...b.teile.values()]
    const drin = (e: number, n: number) => teile.some((t) => imRaster(t.raster, e, n))
    void schiffeLaden().then((d) => {
      if (weg) return
      daten = d
      if (!d) { setSchiffZeile(tr('Schiffe: der Fahrplan ist hier nicht geladen.')); return }
      const st = /^\d{8}$/.test(d.stand) ? `${Number(d.stand.slice(6))}.${Number(d.stand.slice(4, 6))}.${d.stand.slice(0, 4)}` : d.stand
      void st
      setSchiffZeile(tr('Schiffe fahren nach Fahrplan und nicht live'))
      setTimeout(() => { if (!weg) setSchiffZeile(null) }, HINWEIS_KURZ_MS)
    })
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), skala = new THREE.Vector3(), oben = new THREE.Vector3(0, 1, 0)
    const mitte = new THREE.Vector3(), auge = new THREE.Vector3()
    const schritt = () => {
      if (!daten) return
      const jetzt = jetztImFahrplan(daten)
      if (performance.now() > neuUm) {
        neuUm = performance.now() + 2000
        unterwegs = []
        for (const f of daten.fahrten) { const st = zugStelle(f, jetzt.tag, jetzt.minuten); if (st) unterwegs.push({ f, st }) }
      }
      // aus der Ferne grösser, wie die Züge: mindestens SCHIFF_FERN des Abstands der Kamera lang
      k.wurzel.getWorldPosition(mitte)
      const cam = k.renderer.xr.isPresenting ? k.renderer.xr.getCamera() : k.kamera
      const abstand = cam.getWorldPosition(auge).distanceTo(mitte) / Math.max(1e-9, k.wurzel.scale.x)
      const gross = Math.max(1, (abstand * SCHIFF_FERN) / laenge)
      skala.setScalar(mass * gross)
      let zahl = 0, zeigt = false
      for (const u of unterwegs) {
        if (zahl >= SCHIFFE_HOECHSTENS) break
        const st = zugStelle(u.f, jetzt.tag, jetzt.minuten)
        if (!st) continue
        const h = u.f.halte
        const [j, anteil] = st.art === 'fahrt' ? [st.i, st.anteil] : st.i + 1 < h.length ? [st.i, 0] : [st.i - 1, 1]
        const w = daten.weg(h[j].abk, h[j + 1].abk)
        if (!w) continue
        const p = schiffBei(w, anteil * w.laenge)
        if (!drin(p.e, p.n)) continue
        const z = bestandHoehe(b, p.e, p.n)
        if (!Number.isFinite(z)) continue
        v.set((p.e - lage.cE) / 1000, z / 1000, -(p.n - lage.cN) / 1000)
        q.setFromAxisAngle(oben, Math.atan2(p.de, -p.dn))
        m.compose(v, q, skala)
        netz.setMatrixAt(zahl, m)
        ;(mitten[zahl] ??= new THREE.Vector3()).copy(v)
        gezeichnet[zahl] = u.f
        // Horn beim Ablegen: das Schiff lag an der Ländte i und fährt jetzt von dort weg (nur wenn die Zeit von selbst läuft)
        const vorher = liegtVorher.get(u.f.id)
        if (st.art === 'fahrt' && vorher === st.i && Math.abs(jetzt.minuten - hornMinute) < 0.2) {
          const brille = k.renderer.xr.isPresenting
          const d = brille ? k.wurzel.localToWorld(welt.copy(v)).distanceTo(auge) * (stehenAn ? 1 : ZUG_HOEREN_BRILLE)
            : v.distanceTo(k.wurzel.worldToLocal(welt.copy(auge))) * 1000 * ZUG_HOEREN_BLICK_M
              / Math.max(ZUG_HOEREN_BLICK_M, (1000 * k.kamera.position.distanceTo(k.steuerung.target)) / Math.max(1e-9, k.wurzel.scale.x))
          if (d < HORN_BIS_M) hornAbstand = Math.min(hornAbstand, d)
        }
        liegtNeu.set(u.f.id, st.art === 'halt' ? st.i : -1)
        if (u.f.id === gewaehlt) {
          zeigt = true
          schild.position.set(v.x, v.y + 0.012 * mass * gross, v.z)
          const zeilen = zeilenVon(u.f, st), text = zeilen.join('|')
          if (text !== schildText) { schildText = text; schildMalen(zeilen) }
          schildEinpassen(schild, k.renderer, k.kamera)
        }
        zahl++
      }
      gezeichnet.length = zahl
      liegtVorher = liegtNeu; liegtNeu = new Map(); hornMinute = jetzt.minuten
      if (hornAbstand < HORN_BIS_M) schiffshorn((1 - hornAbstand / HORN_BIS_M) ** 2)
      hornAbstand = Infinity
      schild.visible = zeigt
      netz.count = zahl
      netz.instanceMatrix.needsUpdate = true
      const ziele = zielen()
      if (ziele.size || geleuchtet.size) {
        for (let i = 0; i < zahl; i++) netz.setColorAt(i, ziele.has(gezeichnet[i].id) ? hell : normal)
        if (netz.instanceColor) netz.instanceColor.needsUpdate = true
      }
      geleuchtet = ziele
    }
    let liegtVorher = new Map<number, number>(), liegtNeu = new Map<number, number>(), hornMinute = NaN, hornAbstand = Infinity
    const welt = new THREE.Vector3()
    k.jeBild.push(schritt)
    // nur in einer Testfassung (VITE_S3D_TEST): wo die Schiffe auf dem Bild sind, in Bildpunkten
    if (import.meta.env.VITE_S3D_TEST) {
      ;(window as unknown as { s3dSchiffe: unknown }).s3dSchiffe = () => {
        const r = k.renderer.domElement.getBoundingClientRect()
        return mitten.slice(0, gezeichnet.length).map((p) => {
          const w = k.wurzel.localToWorld(p.clone()).project(k.kamera)
          return [r.left + ((w.x + 1) / 2) * r.width, r.top + ((1 - w.y) / 2) * r.height]
        })
      }
    }
    return () => {
      weg = true
      const i = k.jeBild.indexOf(schritt); if (i >= 0) k.jeBild.splice(i, 1)
      k.wurzel.remove(gruppe); stoff.dispose(); netz.geometry.dispose(); netz.dispose(); schild.material.map?.dispose(); schild.material.dispose()
      k.renderer.domElement.removeEventListener('pointermove', mausZiel); k.renderer.domElement.removeEventListener('pointerleave', mausWeg)
    }
  }, [schiffe, b, stufe, knoepfe])
  // ein Auto oder ein Lastwagen von Hand entfernen (Michael, 2026-11-17: «wenn man bei Staus oder einfach auch sonst Autos und LKWs welche in der Quere
  // stehen manuell entfernen könnte. Z.B. drauftippen und dann löschen»): ein Tipp wählt es (gelb), darunter «Entfernen»; weg bis zum nächsten Laden des Felds
  const [autoWahl, setAutoWahl] = useState<string | null>(null)
  const autoEntfernen = useRef<(() => void) | null>(null), autoAbwahl = useRef<(() => void) | null>(null)
  // die Knöpfe zum Entfernen etwas über dem gewählten Fahrzeug (Michael, 2026-11-18: «Button Auto resp Lastwagen entfernen soll etwas oberhalb des Fahrzeuges stehen»)
  const autoKnopfRef = useRef<HTMLDivElement>(null)
  // Autos auf Autobahnen und Autostrassen (komponenten/Autos.ts, pipeline/build_autos.py; Michael, 2026-11-10: «Möglich Autos aus den Autobahnen
  // wegzuretuschieren und durch fahrende Modelle zu ersetzen?»): seit 2026-11-21 nur im Feld von 1 km (vorher auch 4 km), mit dem Knopf «Autos»; die stehenden Autos
  // im Luftbild retuschiert, solange der Knopf an ist; so viele, wie laut der nächsten Zählstelle des ASTRA zu dieser Stunde fahren
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!k || !lage || !autos || stufe !== 'nah') return
    let weg = false
    const gruppe = new THREE.Group()
    gruppe.name = 'autos'
    gruppe.userData.bleibt = true
    k.wurzel.add(gruppe)
    const teile = [...b.teile.values()], rand = teile.map((t) => t.rahmen)
    const e0 = Math.min(...rand.map((x) => x.e0)), e1 = Math.max(...rand.map((x) => x.e0 + x.b))
    const n0 = Math.min(...rand.map((x) => x.n1 - x.h)), n1 = Math.max(...rand.map((x) => x.n1))
    const drin = (e: number, n: number) => teile.some((t) => imRaster(t.raster, e, n))
    const retuschiert: Array<{ ctx: CanvasRenderingContext2D; bild: HTMLCanvasElement; liste: Retusche[] }> = []
    const bildNeu = (c: HTMLCanvasElement) => k.wurzel.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined
      if (m && !Array.isArray(m) && m.map?.image === c) m.map.needsUpdate = true
    })
    const stoff = new THREE.MeshLambertMaterial({ vertexColors: true }), lichtStoff = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
    // nachts ein Lichtkegel vor jedem Auto, gezeichnet wie die Stirnlichter der Züge
    const kegelStoff = new THREE.MeshBasicMaterial({ map: stirnBild(), color: '#ffffff', transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
    const kegelGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5)
    let kegel: THREE.InstancedMesh | null = null
    randSchnitt(kegelStoff, b, lage)
    let netz: THREE.InstancedMesh | null = null, lichter: THREE.InstancedMesh | null = null, lichterRund: THREE.InstancedMesh | null = null
    // SUV und Pick-up je ein eigenes Netz (Index 1 und 2; 0 ist netz und lichter oben)
    const artNetz: THREE.InstancedMesh[] = [], artLichter: THREE.InstancedMesh[] = [], artRund: THREE.InstancedMesh[] = []
    let kleinDoppel: THREE.InstancedMesh | null = null
    const heckNetz: THREE.InstancedMesh[] = []
    let lkwNetz: THREE.InstancedMesh | null = null, lkwLichter: THREE.InstancedMesh | null = null
    let schritt: (() => void) | null = null, fussAufraeumen: (() => void) | null = null
    void autosLaden(e0, n0, e1, n1).catch(() => null).then((d) => {
      if (weg || !d || !d.stuecke.length) return
      // Retusche unter den Fahrbahnen ausserhalb von Brücken (auf Brücken liegt die gezeichnete Brücke darüber)
      const streifen: Streifen[] = []
      for (const st of d.stuecke) {
        if (st.bruecke) continue
        // übrige Strassen: nur ab STRASSE_RETUSCHE_AB_M Breite laut Klasse, je Seite die halbe Breite und etwas
        if (st.strasse && st.strasse.breite < STRASSE_RETUSCHE_AB_M) continue
        const r = st.strasse ? st.strasse.breite / 2 + STRASSE_RETUSCHE_PLUS_M : st.art === 0 ? AUTO_RETUSCHE_EINWEG_M : AUTO_RETUSCHE_BEIDE_M
        const p = Array.from(st.e, (e, i) => [e, st.n[i]] as [number, number])
        streifen.push({ p, lo: p.map(() => -r), hi: p.map(() => r) })
      }
      // die Farben des Luftbilds vor der Retusche, um die Fahrbahnen der übrigen Strassen zu messen (fahrbahnMessen), nur wo das Bild fein genug ist
      const vorher: Array<{ r: typeof teile[number]['rahmen']; d: Uint8ClampedArray; w: number; h: number; px: number }> = []
      for (const t of teile) {
        const c = t.bild, px = c.width / t.rahmen.b
        if (px < MESS_PX_JE_M) continue
        const ctx = c.getContext('2d', { willReadFrequently: true })
        if (ctx) vorher.push({ r: t.rahmen, d: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height, px })
      }
      for (const t of teile) {
        const r = t.rahmen, c = t.bild
        const hier = streifen.filter((st) => st.p.some(([e, n]) => e > r.e0 - 50 && e < r.e0 + r.b + 50 && n < r.n1 + 50 && n > r.n1 - r.h - 50))
        const ctx = hier.length ? c.getContext('2d', { willReadFrequently: true }) : null
        if (!ctx) continue
        const liste = fahrbahnRetusche(ctx, c.width, c.height, r.e0, r.n1, c.width / r.b, hier)
        if (liste.length) { retuschiert.push({ ctx, bild: c, liste }); bildNeu(c) }
      }
      // auf Brücken nahtlos wie die gezeichnete Brücke (brueckeAnschliessen): eine Kopie, die geladenen Stücke bleiben für andere Felder
      // nicht angeschlossen, wo in derselben Kette gleich ein weiteres Brückenstück folgt (wie bei der gezeichneten Brücke)
      const brueckenEnden = new Map<string, number>()
      const endeSchl = (e: number, n: number) => `${Math.round(e)}_${Math.round(n)}`
      for (const st of d.stuecke) if (st.bruecke) for (const i of [0, st.e.length - 1]) { const k = endeSchl(st.e[i], st.n[i]); brueckenEnden.set(k, (brueckenEnden.get(k) ?? 0) + 1) }
      const stuecke = d.stuecke.map((st) => {
        if (!st.bruecke) return st
        const h = Float32Array.from(st.h)
        brueckeAnschliessen(st.e, st.n, h, (e, n) => (brueckenEnden.get(endeSchl(e, n)) === 1 ? bestandHoehe(b, e, n) : NaN))
        return { ...st, h }
      })
      const ketten = kettenBauen(stuecke, (kette) => {
        const z = d.index.ketten[kette]
        const zs = z === null || z === undefined ? null : d.index.zaehlstellen[z]
        return zs ? [zs[3], zs[4], zs[6] ?? null, zs[7] ?? null] : null
      })
      if (vorher.length) {
        const farbe = (e: number, n: number) => {
          for (const v of vorher) {
            const x = Math.floor((e - v.r.e0) * v.px), y = Math.floor((v.r.n1 - n) * v.px)
            if (x < 0 || y < 0 || x >= v.w || y >= v.h) continue
            const o = (y * v.w + x) * 4
            return (v.d[o] << 16) | (v.d[o + 1] << 8) | v.d[o + 2]
          }
          return -1
        }
        const pxM = 1 / Math.max(...vorher.map((v) => v.px))
        for (const kk of ketten.values()) fahrbahnMessen(kk, farbe, pxM)
        vorher.length = 0
        if (import.meta.env.VITE_S3D_TEST) (window as unknown as { s3dSpuren: unknown }).s3dSpuren = () => [...ketten.values()].filter((x) => x.art === 2).map((x) => [x.stuecke[0].kette, x.mess ? Math.round(x.mess.mitte.reduce((a, y) => a + y, 0) / x.mess.mitte.length * 10) / 10 : null, x.mess ? Math.round(x.mess.halb.reduce((a, y) => a + y, 0) / x.mess.halb.length * 10) / 10 : null])
      }
      const zahlAlle = [...ketten.values()].reduce((a, x) => a + x.autos.length, 0)
      // mit den übrigen Strassen mehr (Annahme zur Grafik, nicht gemessen)
      const handy = hoechstensFelder() === 4
      const hoechstens = Math.min(zahlAlle, handy ? 5000 : 12000)
      if (!hoechstens) return
      netz = new THREE.InstancedMesh(autoForm(), stoff, hoechstens)
      netz.count = 0; netz.castShadow = true; netz.receiveShadow = false; netz.frustumCulled = false
      // die Farbe je Auto fest, einmal gerechnet
      const farben: THREE.Color[] = [], lkwFarben: THREE.Color[] = [], arten: AutoArt[] = [], cabrios: boolean[] = [], runde: boolean[] = [], doppel: boolean[] = [], heckArten: number[] = []
      for (const kk of ketten.values()) for (const a of kk.autos) { farben.push(lackFarbe(a.farbe)); lkwFarben.push(lkwFarbe(a.farbe)); arten.push(autoArt(a.farbe)); cabrios.push(autoCabrio(a.farbe)); runde.push(autoRundeLichter(a.farbe)); doppel.push(autoDoppelLichter(a.farbe)); heckArten.push(autoHeckArt(a.farbe)); a.farbe = farben.length - 1 }
      // weiterfahren über Kreuzungen und Kreisel (weiterNach in Autos.ts; Michael, 2026-11-16): je Auto sein Platz am Anfang, das Netz der Enden
      const autoNetz = netzBauen(ketten.values()), alleAutos: AutoPlatz[] = []
      for (const kk of ketten.values()) for (const a of kk.autos) { a.heim = { kk, richtung: a.richtung, spur: a.spur, ms: a.ms }; alleAutos.push(a) }
      let letzteSek: number | null = null
      // von Hand gewählt (autoWahl): was im letzten Bild gezeichnet war, Mitte im Raum des Modells (km) und halbe Länge; das gewählte gelb
      let gewaehlt: AutoPlatz | null = null, gewaehltFehlt = 0
      const sichtbar: Array<{ a: AutoPlatz; x: number; y: number; z: number; halb: number; lkw: boolean }> = []
      const abwahl = () => { gewaehlt = null; setAutoWahl(null) }
      autoAbwahl.current = abwahl
      autoEntfernen.current = () => { if (gewaehlt) gewaehlt.entfernt = true; abwahl() }
      const umkehr = new THREE.Matrix4(), pr = new THREE.Vector3()
      k.wenn.auto = (welt) => {
        umkehr.copy(k.wurzel.matrixWorld).invert()
        const r = welt.clone().applyMatrix4(umkehr)
        let best: { a: AutoPlatz; lkw: boolean; t: number } | null = null
        for (const x of sichtbar) {
          pr.set(x.x, x.y, x.z)
          const t = pr.clone().sub(r.origin).dot(r.direction)
          if (t <= 0) continue
          const grenze = Math.max(x.halb * AUTO_TIPP_LAENGE, t * Math.tan(ZUG_TIPP_WINKEL))
          if (r.distanceSqToPoint(pr) <= grenze * grenze && (!best || t < best.t)) best = { a: x.a, lkw: x.lkw, t }
        }
        if (!best) { if (gewaehlt) abwahl(); return false }
        gewaehlt = best.a; gewaehltFehlt = 0
        setAutoWahl(best.lkw ? 'Lastwagen' : 'Auto')
        return true
      }
      // nur in einer Testfassung (VITE_S3D_TEST): wo das nächste gezeichnete Auto auf dem Bild ist, und wie viele entfernt sind
      if (import.meta.env.VITE_S3D_TEST) {
        const w = window as unknown as { s3dAutoPunkt: () => number[] | null; s3dAutosEntfernt: () => number }
        w.s3dAutoPunkt = () => {
          const rr = k.renderer.domElement.getBoundingClientRect()
          const ziel = k.steuerung.target.clone(); k.wurzel.worldToLocal(ziel)
          const x = [...sichtbar].sort((p, q) => Math.hypot(p.x - ziel.x, p.z - ziel.z) - Math.hypot(q.x - ziel.x, q.z - ziel.z))[0]
          if (!x) return null
          const v = k.wurzel.localToWorld(new THREE.Vector3(x.x, x.y, x.z)).project(k.kamera)
          return [rr.left + ((v.x + 1) / 2) * rr.width, rr.top + ((1 - v.y) / 2) * rr.height]
        }
        w.s3dAutosEntfernt = () => [...drauf.values()].flat().filter((a) => a.entfernt).length
      }
      const drauf = new Map<AutoKette, AutoPlatz[]>()
      // wo die Autos im letzten Bild standen, und das Raster dieses Bilds (nie ineinander, KORRIDOR_* in Autos.ts)
      let raster = new AutoRaster(), rasterNeu = new AutoRaster()
      gruppe.add(netz)
      // SUV und Pick-up (Michael, 2026-11-11: «aus jedem 5. Auto einen SUV … aus jedem 15. einen Pick-Up»)
      // dazu Kleinwagen, Minibus, Kombi, Sportwagen und Cabriolet (Michael, 2026-11-14)
      for (const art of AUTO_ARTEN) {
        const n = new THREE.InstancedMesh(autoForm(art), stoff, hoechstens)
        n.count = 0; n.castShadow = true; n.receiveShadow = false; n.frustumCulled = false
        gruppe.add(n); artNetz[art] = n
        const l = new THREE.InstancedMesh(autoLichter(AUTO_ART_LANG_M[art], AUTO_ART_BREIT_M[art], false, false, false), lichtStoff, hoechstens)
        l.count = 0; l.frustumCulled = false
        gruppe.add(l); artLichter[art] = l
        const r = new THREE.InstancedMesh(autoLichter(AUTO_ART_LANG_M[art], AUTO_ART_BREIT_M[art], true, false, false), lichtStoff, hoechstens)
        r.count = 0; r.frustumCulled = false
        gruppe.add(r); artRund[art] = r
      }
      // Kleinwagen mit je zwei runden Scheinwerfern (autoDoppelLichter in Autos.ts; Michael, 2026-11-17)
      kleinDoppel = new THREE.InstancedMesh(autoLichter(AUTO_ART_LANG_M[3], AUTO_ART_BREIT_M[3], true, true, false), lichtStoff, hoechstens)
      kleinDoppel.count = 0; kleinDoppel.frustumCulled = false
      gruppe.add(kleinDoppel)
      // Lastwagen (Michael, 2026-11-10: «Bitte auch LKWs einfügen»): nur auf der rechten Spur, so viele wie der Anteil Schwerverkehr laut ASTRA
      lkwNetz = new THREE.InstancedMesh(lkwForm(), stoff, hoechstens)
      lkwNetz.count = 0; lkwNetz.castShadow = true; lkwNetz.frustumCulled = false
      gruppe.add(lkwNetz)
      lkwLichter = new THREE.InstancedMesh(autoLichter(LKW_LANG_M, LKW_BREIT_M), lichtStoff, hoechstens)
      lkwLichter.count = 0; lkwLichter.frustumCulled = false
      gruppe.add(lkwLichter)
      // Scheinwerfer und Rücklichter, auch am Tag
      lichter = new THREE.InstancedMesh(autoLichter(undefined, undefined, false, false, false), lichtStoff, hoechstens)
      lichter.count = 0; lichter.frustumCulled = false
      gruppe.add(lichter)
      // runde Scheinwerfer bei jedem 4. Auto (autoRundeLichter in Autos.ts)
      lichterRund = new THREE.InstancedMesh(autoLichter(undefined, undefined, true, false, false), lichtStoff, hoechstens)
      lichterRund.count = 0; lichterRund.frustumCulled = false
      gruppe.add(lichterRund)
      // Rücklichter je Art des Autos und Art der Lichter (autoHeck in Autos.ts; Michael, 2026-11-17)
      for (let art = 0; art < AUTO_ART_LANG_M.length; art++) for (let t = 0; t < HECK_ARTEN; t++) {
        const hm = new THREE.InstancedMesh(autoHeck(AUTO_ART_LANG_M[art], AUTO_ART_BREIT_M[art], t), lichtStoff, hoechstens)
        hm.count = 0; hm.frustumCulled = false
        gruppe.add(hm); heckNetz[art * HECK_ARTEN + t] = hm
      }
      kegel = new THREE.InstancedMesh(kegelGeo, kegelStoff, 2 * hoechstens)
      kegel.count = 0; kegel.frustumCulled = false; kegel.renderOrder = 2
      gruppe.add(kegel)
      const kegelS = new THREE.Vector3(AUTO_KEGEL_BREIT_M / 1000, 1, AUTO_KEGEL_LANG_M / 1000), kegelV = new THREE.Vector3()
      // je Auto eine eigene Länge, Helligkeit und Lichtfarbe der Kegel (kegelArt in Autos.ts; Michael, 2026-11-17)
      const kegelArten = Array.from({ length: 997 }, (_, i) => kegelArt(i))
      // Vorbeifahrt (Aufnahme in src/audio.ts): je Auto der Abstand fürs Ohr jetzt und in AUTO_SPITZE_S ± 0,1 s; liegt dort sein nächster Punkt,
      // beginnt die Aufnahme jetzt, so fällt ihre lauteste Stelle auf die Vorbeifahrt; voll bis AUTO_HOEREN_VOLL_M, still ab AUTO_HOEREN_BIS_M
      autoKlangLaden()
      let hoerUm = 0, brille = false, ohr = 1
      const auge = new THREE.Vector3(), augeLokal = new THREE.Vector3(), hv = new THREE.Vector3()
      const zuletzt = new WeakMap<object, number>()
      const ohrAbstand = (e: number, n: number, z: number) => {
        hv.set((e - lage.cE) / 1000, z / 1000, -(n - lage.cN) / 1000)
        if (brille) return k.wurzel.localToWorld(hv).distanceTo(auge) * (stehenAn ? 1 : ZUG_HOEREN_BRILLE)
        return (hv.distanceTo(augeLokal) * 1000 * ohr)
      }
      const hoerenPruefen = (kk: AutoKette, a: { richtung: 1 | -1; ms: number },
        lauf: number, e: number, n: number, z: number) => {
        const jetztD = ohrAbstand(e, n, z)
        // weit weg: in AUTO_SPITZE_S nicht nah genug (in der Brille grob, ihr Massstab wechselt)
        if (brille ? jetztD > 3 * AUTO_HOEREN_BIS_M : jetztD > AUTO_HOEREN_BIS_M + a.ms * (AUTO_SPITZE_S + 1) * ohr) return
        const bei = (dt: number) => {
          const l = (((lauf + a.ms * dt) % kk.L) + kk.L) % kk.L, p = autoBei(kk, a.richtung === 1 ? l : kk.L - l)
          if (!p) return Infinity
          return ohrAbstand(p.e, p.n, p.bruecke ? p.h : z)
        }
        const d0 = bei(AUTO_SPITZE_S - 0.1), d1 = bei(AUTO_SPITZE_S), d2 = bei(AUTO_SPITZE_S + 0.1)
        if (!(d1 <= d0 && d1 <= d2) || d1 >= AUTO_HOEREN_BIS_M) return
        const jetztMs = performance.now()
        if ((zuletzt.get(a) ?? -Infinity) > jetztMs - 6000) return
        zuletzt.set(a, jetztMs)
        // nur in einer Testfassung (VITE_S3D_TEST): wie viele Vorbeifahrten erklungen sind
        if (import.meta.env.VITE_S3D_TEST) { const w = window as unknown as { s3dAutoTon?: number }; w.s3dAutoTon = (w.s3dAutoTon ?? 0) + 1 }
        const laut = Math.min(1, ((AUTO_HOEREN_BIS_M - d1) / (AUTO_HOEREN_BIS_M - AUTO_HOEREN_VOLL_M))) ** 2
        autoVorbei(laut)
        // ab und zu kurz gehupt, an Autobahnen öfter als auf anderen Strassen (Michael, 2026-11-17)
        if (Math.random() < (kk.art === 0 ? AUTO_HUPE_ANTEIL : STRASSE_HUPE_ANTEIL)) hupe(laut, 'kurz')
      }
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), eins = new THREE.Vector3(1, 1, 1), oben = new THREE.Vector3(0, 1, 0)
      // Halten für Fussgänger (Autos.ts; Michael, 2026-11-10: «Genau ein Auto darf auch mal halten (bei Fussgänger hie und da) und auch mal hupen»)
      const halte: Halt[] = [], verzug = new Map<AutoPlatz, Verzug>(), gestaut = new Set<AutoKette>()
      const kandidaten: Array<{ kk: AutoKette; a: AutoPlatz; lauf: number; lang: number }> = []
      let zuletztS = performance.now() / 1000, haltNr = 0
      const zielLokal = new THREE.Vector3()
      fussAufraeumen = () => { for (const h of halte) if (h.fuss) fussWeg(h.fuss); halte.length = 0 }
      const haltBeginnen = (jetzt: number, nachtsWeniger: boolean, immer = false) => {
        if (!kandidaten.length || halte.length >= HALT_HOECHSTENS || (!immer && Math.random() > HALT_JE_S * 0.1 * (nachtsWeniger ? 0.3 : 1))) return
        const c = kandidaten[Math.floor(Math.random() * kandidaten.length)]
        if (halte.some((h) => h.kk === c.kk)) return
        const S = c.lauf + 15 + c.lang / 2
        if (S + 5 > c.kk.L) return
        const p = autoBei(c.kk, c.a.richtung === 1 ? S + FUSS_VOR_M : c.kk.L - S - FUSS_VOR_M)
        if (!p || p.bruecke || !drin(p.e, p.n)) return
        const halb = (c.kk.stuecke[0].strasse?.breite ?? 6) / 2 + 1
        const fussAb = jetzt + 15 / c.a.ms + 0.3, fussBis = fussAb + (2 * halb) / FUSS_MS
        const fuss = fussgaenger(haltNr++)
        fuss.visible = false
        gruppe.add(fuss)
        halte.push({ kk: c.kk, richtung: c.a.richtung, S, bis: fussBis + 0.6, fussAb, fussBis, e: p.e, n: p.n, de: p.de * c.a.richtung, dn: p.dn * c.a.richtung,
          halb, hupenUm: Math.random() < HALT_HUPE ? fussAb + 1.5 + Math.random() * 2 : null, fuss })
        gestaut.add(c.kk)
      }
      const fussSetzen = (jetzt: number) => {
        for (let i = halte.length - 1; i >= 0; i--) {
          const h = halte[i]
          if (jetzt > h.bis && !(h.fuss?.visible)) {
            if (h.fuss) fussWeg(h.fuss)
            halte.splice(i, 1); continue
          }
          if (h.hupenUm !== null && jetzt >= h.hupenUm) {
            h.hupenUm = null
            const d = ohrAbstand(h.e, h.n, bestandHoehe(b, h.e, h.n))
            if (d < AUTO_HOEREN_BIS_M) hupe(Math.min(1, (AUTO_HOEREN_BIS_M - d) / (AUTO_HOEREN_BIS_M - AUTO_HOEREN_VOLL_M)) ** 2)
          }
          const f = h.fuss
          if (!f) continue
          const t = (jetzt - h.fussAb) / (h.fussBis - h.fussAb)
          f.visible = t >= 0 && t <= 1
          if (!f.visible) { if (t > 1) { fussWeg(f); h.fuss = null } continue }
          // von rechts nach links quer über die Strasse; rechts der Fahrtrichtung ist (dn, -de)
          const quer = h.halb * (1 - 2 * t), e = h.e + h.dn * quer, n = h.n - h.de * quer
          const z = bestandHoehe(b, e, n)
          f.position.set((e - lage.cE) / 1000, (Number.isFinite(z) ? z : 0) / 1000, -(n - lage.cN) / 1000)
          f.rotation.y = Math.atan2(-h.dn, -h.de)
          const schwung = Math.sin(jetzt * 7) * 0.45
          let j = 0
          for (const o of f.children) if (o.name === 'bein') o.rotation.x = j++ ? schwung : -schwung
        }
      }
      schritt = () => {
        if (!netz) return
        const ms = Date.now() + szenenZeit.versatzMs, sek = ms / 1000
        const jetztS = performance.now() / 1000, dt = Math.min(0.5, jetztS - zuletztS)
        zuletztS = jetztS
        // Anteil der grössten Dichte dieser Stunde: Tag 6 bis 22 Uhr, sonst Nacht (Schweizer Zeit der Szene)
        const stunde = jetztImFahrplan({ von: '2000-01-01' }, new Date(ms)).minuten / 60, tag = stunde >= 6 && stunde < 22
        let zahl = 0, lkwZahl = 0, kegelZahl = 0
        sichtbar.length = 0
        const artZahl = [0, 0, 0, 0, 0, 0, 0, 0], artRundZahl = [0, 0, 0, 0, 0, 0, 0, 0]
        let doppelZahl = 0
        const heckZahl = heckNetz.map(() => 0)
        let rundZahl = 0
        // von Mai bis September (Monat der Szene, Schweizer Zeit genähert mit UTC + 1 h) fährt ein Teil der Autos offen
        const monat = new Date(ms + 3600_000).getUTCMonth(), sommer = monat >= 4 && monat <= 8
        const artVon = (i: number): AutoArt => (sommer && arten[i] === 0 && cabrios[i] ? AUTO_CABRIO : arten[i])
        const nacht = fensterNacht.value > 0
        // Sonntagsfahrverbot (Michael, 2026-11-15: «Keine LKWs am Sonntag. Die dürfen dann nicht fahren»): an Sonn- und Feiertagen nach Schweizer Zeit
        // fahren keine Lastwagen, ihre Plätze bleiben leer (Ausnahmebewilligungen nicht berücksichtigt)
        const sonntag = fahrverbotTag(ms)
        // zu hören: alle 0,1 s, ob ein Auto in AUTO_SPITZE_S am nächsten an der Stelle ist, wo man hinhört (wie bei den Zügen)
        const hoeren = performance.now() >= hoerUm
        if (hoeren) {
          hoerUm = performance.now() + 100
          brille = k.renderer.xr.isPresenting
          const cam = brille ? k.renderer.xr.getCamera() : k.kamera
          cam.getWorldPosition(auge); augeLokal.copy(auge); k.wurzel.worldToLocal(augeLokal)
          const blickM = 1000 * k.kamera.position.distanceTo(k.steuerung.target) / Math.max(1e-9, k.wurzel.scale.x)
          ohr = ZUG_HOEREN_BLICK_M / Math.max(ZUG_HOEREN_BLICK_M, blickM)
        }
        let stauD = Infinity
        if (hoeren) {
          kandidaten.length = 0
          if (brille) zielLokal.copy(augeLokal); else { zielLokal.copy(k.steuerung.target); k.wurzel.worldToLocal(zielLokal) }
        }
        const zielE = lage.cE + zielLokal.x * 1000, zielN = lage.cN - zielLokal.z * 1000
        // jedes Auto fährt weiter; am Ende seiner Kette auf eine anschliessende (weiterNach), sonst wieder vom Anfang der eigenen. Nach einem Sprung
        // der Zeit (Zeitreise, Seite im Hintergrund) stehen alle wieder an ihrem Platz laut der eigenen Kette
        const sprung = letzteSek === null || Math.abs(sek - letzteSek - dt) > 3
        letzteSek = sek
        // ob ein Auto fährt (Anteil der Stunde) und ein Lastwagen ist, nach seiner eigenen Kette (sonst wechselte es beim Abbiegen)
        const anteilVon = (a: AutoPlatz) => { const h = a.heim!.kk; return (tag ? h.tag : h.nacht) / Math.max(1, h.tag, h.nacht) }
        const lkwVon = (a: AutoPlatz) => { const h = a.heim!.kk; return tag ? h.lkwTag : h.lkwNacht }
        const aktiv = (a: AutoPlatz) => !a.entfernt && a.ab < anteilVon(a) && !(sonntag && a.lkw < lkwVon(a))
        // Abstand zum Vordermann auf übrigen Strassen (nach den Lagen des letzten Bilds) und Rechtsvortritt an Kreuzungen (VORTRITT_* in Autos.ts)
        const folge = new Map<AutoPlatz, number>(), ankommen = new Map<string, Array<{ a: AutoPlatz; de: number; dn: number }>>()
        if (!sprung) {
          for (const [kk, hier] of drauf) {
            if (kk.art < 2) continue
            for (const r of [1, -1] as const) {
              const reihe = hier.filter((a) => a.richtung === r && aktiv(a)).sort((x, y) => y.lauf! - x.lauf!)
              for (let i = 1; i < reihe.length; i++) folge.set(reihe[i], reihe[i - 1].lauf! - reihe[i].lauf! - FOLGE_ABSTAND_M)
              const vorn = reihe[0]
              if (!vorn?.nach || !kk.enden || !kk.richtungen || kk.L - vorn.lauf! > VORTRITT_M) continue
              const ke = r === 1 ? kk.enden[2] : kk.enden[0], kn = r === 1 ? kk.enden[3] : kk.enden[1]
              const schl = `${Math.round(ke / 6)}_${Math.round(kn / 6)}`
              let l = ankommen.get(schl)
              if (!l) ankommen.set(schl, (l = []))
              l.push({ a: vorn, de: r === 1 ? kk.richtungen[2] : -kk.richtungen[0], dn: r === 1 ? kk.richtungen[3] : -kk.richtungen[1] })
            }
          }
        }
        const warten = new Set<AutoPlatz>()
        for (const l of ankommen.values()) {
          if (l.length < 2) continue
          for (const x of l) {
            if (x.a.kk!.kreisel || (x.a.wartet ?? 0) > VORTRITT_HOECHSTENS_S) continue
            // von rechts: das andere liegt rechts der eigenen Richtung (rechts von (de, dn) ist (dn, -de)); im Kreisel hat jedes Vortritt
            if (l.some((y) => y.a !== x.a && y.a.kk !== x.a.kk && (y.a.kk!.kreisel || -y.de * x.dn + y.dn * x.de > 0.5))) warten.add(x.a)
          }
        }
        if (import.meta.env.VITE_S3D_TEST) { const z = window as unknown as { s3dWarten?: number }; z.s3dWarten = Math.max(z.s3dWarten ?? 0, warten.size) }
        drauf.clear()
        for (const a of alleAutos) {
          const h = a.heim!
          if (sprung || !a.kk) {
            a.kk = h.kk; a.richtung = h.richtung; a.spur = h.spur; a.ms = h.ms; a.msZiel = h.ms; a.abgebogen = 0
            a.lauf = (((a.s0 + h.ms * sek) % h.kk.L) + h.kk.L) % h.kk.L
            a.nach = undefined; a.von = undefined; a.kurveH = 0; a.wartet = 0; a.faedeln = undefined
            a.bild = undefined; a.steckt = 0; a.durch = false
            verzug.delete(a)
          } else {
            // Tempo: zum Tempo der Kette, höchstens so schnell, dass es vor der Haltelinie oder dem Vordermann noch anhalten kann
            let platz = folge.get(a) ?? Infinity
            if (warten.has(a)) { platz = Math.min(platz, a.kk!.L - HALT_VOR_KREUZUNG_M - a.lauf!); a.wartet = (a.wartet ?? 0) + dt }
            else if ((a.wartet ?? 0) <= VORTRITT_HOECHSTENS_S) a.wartet = 0
            // nie ineinander: das nächste Auto im Weg nach dem letzten Bild, auch auf anderen Ketten; wer zu lange steht, fährt versteckt hindurch
            if (!a.bild) { a.steckt = 0; a.vor = undefined }
            else {
              const frei = korridorPlatz(a.bild, raster)
              if (a.durch) { if (frei > 2 * KORRIDOR_LUECKE_M) { a.durch = false; a.steckt = 0 } }
              else {
                platz = Math.min(platz, frei)
                a.steckt = frei < 0.5 ? (a.steckt ?? 0) + dt : 0
              }
            }
            const ziel = Math.min(a.msZiel ?? a.ms, Math.sqrt(2 * AUTO_BREMSEN * Math.max(0, platz)))
            a.ms = a.ms < ziel ? Math.min(ziel, a.ms + AUTO_ANFAHREN * dt) : ziel
            a.lauf = (a.lauf ?? 0) + a.ms * dt
            // kurz vor dem Ende wählen, wohin es weiterfährt, damit es im Bogen abbiegen kann
            if (a.nach === undefined && a.lauf >= a.kk!.L - Math.min(KURVE_HALB_M, a.kk!.L / 2)) {
              a.nach = weiterNach(autoNetz, a, a.kk!, a.richtung)
              a.kurveH = a.nach && !faedelnZwischen(a.kk!, a.nach.kk) ? Math.min(KURVE_HALB_M, a.kk!.L / 2, a.nach.kk.L / 2) : 0
            }
            for (let i = 0; i < 4 && a.lauf >= a.kk!.L; i++) {
              const rest: number = a.lauf - a.kk!.L
              let w: { kk: AutoKette; richtung: 1 | -1 } | null = a.nach !== undefined ? a.nach : weiterNach(autoNetz, a, a.kk!, a.richtung)
              if (import.meta.env.VITE_S3D_TEST && !w) {
                const en = a.kk!.enden, z = window as unknown as { s3dOffen?: Array<[number, number, number, number]> }
                if (en) { const e = a.richtung === 1 ? en[2] : en[0], n = a.richtung === 1 ? en[3] : en[1]; if (drin(e, n)) (z.s3dOffen ??= []).push([Math.round(e), Math.round(n), a.kk!.art, a.richtung]) }
                else (z.s3dOffen ??= []).push([0, 0, a.kk!.art, a.richtung])
              }
              let vor = 0
              // Einfädeln: ein kurzes Verbindungsstück zwischen Einfahrt und Autobahn (oder Autobahn und Ausfahrt) auslassen
              if (w && istVerbindung(w.kk) && faedelnZwischen(a.kk!, w.kk)) {
                const w2 = weiterNach(autoNetz, a, w.kk, w.richtung)
                if (w2 && !istVerbindung(w2.kk) && faedelnZwischen(w.kk, w2.kk)) { vor = w.kk.L; w = w2 }
              }
              if (w) {
                const alt = a.kk!, faedeln = faedelnZwischen(alt, w.kk)
                a.von = faedeln ? undefined : { kk: a.kk!, richtung: a.richtung, spur: a.spur }
                if (faedeln) a.kurveH = 0
                a.kk = w.kk; a.richtung = w.richtung
                if (w.kk.art !== 0) a.spur = 0
                // auf einem kurzen Verbindungsstück das Tempo behalten, sonst das der neuen Kette (Einfädeln, Autos.ts)
                if (!(faedeln && istVerbindung(w.kk))) a.msZiel = h.ms * kmhAuf(w.kk, a.spur) / kmhAuf(h.kk, h.spur)
                a.faedeln = undefined
                if (faedeln && a.bild) {
                  const ab = Math.max(0, rest) - vor, p = spurLageVor(w.kk, w.richtung, a.spur, ab)
                  if (p) a.faedeln = faedelnStart(p, a.bild.e, a.bild.n, a.bild.de, a.bild.dn, Math.min(w.kk.L - ab - 1, w.kk.art === 0 ? Infinity : FAEDELN_AUS_M), ab)
                  if (import.meta.env.VITE_S3D_TEST && a.faedeln) { const z = window as unknown as { s3dFaedeln?: number[][] }; (z.s3dFaedeln ??= []).push([Math.round(a.faedeln.q0 * 10) / 10, Math.round(a.faedeln.m0 * 100) / 100, Math.round(a.faedeln.E), w.kk.art]) }
                }
              } else {
                a.faedeln = undefined
                a.kk = h.kk; a.richtung = h.richtung; a.spur = h.spur; a.ms = h.ms; a.msZiel = h.ms; a.von = undefined; a.kurveH = 0
              }
              if (import.meta.env.VITE_S3D_TEST) { const z = window as unknown as { s3dWeiter?: number[] }; z.s3dWeiter ??= [0, 0]; z.s3dWeiter[w ? 0 : 1]++ }
              a.abgebogen = (a.abgebogen ?? 0) + 1
              a.nach = undefined; a.wartet = 0
              // ein Rückstand im Stau bleibt erhalten
              a.lauf = rest - vor - (verzug.get(a)?.v ?? 0)
              verzug.delete(a)
            }
            if (a.von && a.lauf > (a.kurveH ?? 0)) a.von = undefined
          }
          let l = drauf.get(a.kk!)
          if (!l) drauf.set(a.kk!, (l = []))
          l.push(a)
        }
        // Stau darf sein, nur wer im Kreis aufeinander wartet, verschwindet eines nach dem anderen (blockadeLoesen in Autos.ts)
        if (!sprung) blockadeLoesen(alleAutos)
        rasterNeu.leeren()
        for (const a of alleAutos) a.bild = undefined
        // zuerst die Autos, die nicht hindurch dürfen, dann die anderen: die werden versteckt, wo sie eines überlappen
        for (const zweite of [false, true]) for (const [kk, hier] of drauf) {
          // gestaut: zuerst alle sichtbaren Autos der Kette, dann je Auto der Verzug
          if (!zweite && gestaut.has(kk)) {
            const liste: Array<{ a: AutoPlatz; lauf: number; lang: number }> = []
            for (const a of hier) {
              const lkwAnteil = lkwVon(a)
              if (a.entfernt || a.ab >= anteilVon(a) || (sonntag && a.lkw < lkwAnteil)) continue
              liste.push({ a, lauf: a.lauf!, lang: a.lkw < lkwAnteil ? LKW_LANG_M : AUTO_ART_LANG_M[artVon(a.farbe)] })
            }
            if (!stauRechnen(liste, halte.filter((h) => h.kk === kk), verzug, jetztS, dt)) gestaut.delete(kk)
          }
          // innerorts (Tempo höchstens 35 km/h) kann ein Halt beginnen
          const innerorts = kk.art >= 2 && (kk.stuecke[0].strasse?.kmh ?? 99) <= 35
          for (const a of hier) {
            if (!!a.durch !== zweite) continue
            if (a.entfernt) { a.bild = undefined; continue }
            const lkwAnteil = lkwVon(a)
            if (a.ab >= anteilVon(a) || zahl >= hoechstens || lkwZahl >= hoechstens) continue
            const lkw = a.lkw < lkwAnteil, art = artVon(a.farbe), lang = lkw ? LKW_LANG_M : AUTO_ART_LANG_M[art]
            if (lkw && sonntag) continue
            if (!lkw && art && artZahl[art] >= hoechstens) continue
            const lauf = a.lauf! - (verzug.get(a)?.v ?? 0)
            // rechts der Fahrtrichtung, auf der Spur (spurLage); vor und nach einer Kreuzung im Bogen von der alten auf die neue Spur (bogen in Autos.ts)
            const H = a.kurveH ?? 0
            let p: SpurLage | null = null
            if (a.nach && H > 0 && lauf > kk.L - H) {
              const p0 = spurLage(kk, a.richtung, a.spur, kk.L - H), p2 = spurLage(a.nach.kk, a.nach.richtung, a.nach.kk.art === 0 ? a.spur : 0, H)
              p = p0 && p2 ? bogen(p0, p2, (lauf - (kk.L - H)) / (2 * H), H) : null
            } else if (a.von && H > 0 && lauf < H) {
              const p0 = spurLage(a.von.kk, a.von.richtung, a.von.spur, a.von.kk.L - H), p2 = spurLage(kk, a.richtung, a.spur, H)
              p = p0 && p2 ? bogen(p0, p2, 0.5 + Math.max(0, lauf) / (2 * H), H) : null
            }
            p ??= a.faedeln ? spurLageVor(kk, a.richtung, a.spur, lauf) : spurLage(kk, a.richtung, a.spur, lauf)
            if (!p) continue
            if (a.faedeln) { if (lauf >= a.faedeln.ab + a.faedeln.E) a.faedeln = undefined; else p = faedelnLage(p, a.faedeln, lauf - a.faedeln.ab) }
            const { e, n, de, dn } = p
            if (!drin(e, n)) continue
            const bild: AutoBild = { a, e, n, de, dn, lang, breit: lkw ? LKW_BREIT_M : AUTO_ART_BREIT_M[art] }
            if (ueberlappt(bild, rasterNeu)) {
              if (import.meta.env.VITE_S3D_TEST) { const w = window as unknown as { s3dVersteckt?: number }; w.s3dVersteckt = (w.s3dVersteckt ?? 0) + 1 }
              continue
            }
            // auf Brücken die gezeichnete Fahrbahn an der Stelle des Autos (deckRef), sonst die eigene Rechnung wie die Brücke
            const deck = p.bruecke ? deckRef.current?.(e, n, p.h) : null
            const z = p.bruecke ? (deck ?? p.h) - 0.1 : bestandHoehe(b, e, n)
            if (!Number.isFinite(z)) continue
            a.bild = bild; rasterNeu.dazu(bild)
            v.set((e - lage.cE) / 1000, z / 1000, -(n - lage.cN) / 1000)
            q.setFromAxisAngle(oben, Math.atan2(de, -dn))
            m.compose(v, q, eins)
            sichtbar.push({ a, x: v.x, y: v.y + (lkw ? 2 : 0.8) / 1000, z: v.z, halb: lang / 2000, lkw })
            if (lkw) lkwNetz!.setMatrixAt(lkwZahl, m); else if (art) artNetz[art].setMatrixAt(artZahl[art], m); else netz.setMatrixAt(zahl, m)
            if (hoeren) {
              hoerenPruefen(kk, a, lauf, e, n, z)
              if (kk.art === 0 && (a.steckt ?? 0) > STAU_HUPE_AB_S) stauD = Math.min(stauD, ohrAbstand(e, n, z))
              if (innerorts && !verzug.has(a) && Math.hypot(e - zielE, n - zielN) < HALT_NAH_M) kandidaten.push({ kk, a, lauf, lang })
            }
            // Scheinwerfer und Rücklichter auch am Tag, der Lichtkegel nur nachts (Michael, 2026-11-17)
            // Rücklichter je Art (autoHeck); Lastwagen haben ihre im eigenen Netz
            if (!lkw) { const hi = art * HECK_ARTEN + heckArten[a.farbe]; if (heckZahl[hi] < hoechstens) heckNetz[hi].setMatrixAt(heckZahl[hi]++, m) }
            if (lkw) lkwLichter!.setMatrixAt(lkwZahl, m)
            else if (art === 3 && doppel[a.farbe]) kleinDoppel!.setMatrixAt(doppelZahl++, m)
            else if (runde[a.farbe]) { if (art) artRund[art].setMatrixAt(artRundZahl[art]++, m); else lichterRund!.setMatrixAt(rundZahl++, m) }
            else if (art) artLichter[art].setMatrixAt(artZahl[art] - artRundZahl[art] - (art === 3 ? doppelZahl : 0), m); else lichter!.setMatrixAt(zahl - rundZahl, m)
            if (nacht) {
              // je Scheinwerfer ein Kegel, links und rechts (Michael, 2026-11-17)
              const aussen = bild.breit / 2 - AUTO_KEGEL_INNEN_M
              const ka = kegelArten[a.farbe % kegelArten.length]
              kegelS.z = AUTO_KEGEL_LANG_M * ka.lang / 1000
              for (const s of [-1, 1]) {
                kegelV.set((e + de * lang / 2 + dn * s * aussen - lage.cE) / 1000, (z + 0.1) / 1000, -(n + dn * lang / 2 - de * s * aussen - lage.cN) / 1000)
                m.compose(kegelV, q, kegelS)
                if (kegelZahl < 2 * hoechstens) { kegel!.setColorAt(kegelZahl, ka.farbe); kegel!.setMatrixAt(kegelZahl++, m) }
              }
            }
            const gew = a === gewaehlt
            if (lkw) lkwNetz!.setColorAt(lkwZahl++, gew ? WAHL_FARBE : lkwFarben[a.farbe])
            else if (art) artNetz[art].setColorAt(artZahl[art]++, gew ? WAHL_FARBE : farben[a.farbe])
            else netz.setColorAt(zahl++, gew ? WAHL_FARBE : farben[a.farbe])
          }
        }
        ;[raster, rasterNeu] = [rasterNeu, raster]
        if (import.meta.env.VITE_S3D_TEST) {
          let g = 0, d = 0, st = 0
          for (const x of alleAutos) { if (x.bild) { g++; if (x.ms < 0.1) st++ } if (x.durch) d++ }
          ;(window as unknown as { s3dKorridor: unknown }).s3dKorridor = { gezeichnet: g, durch: d, stehen: st }
        }
        // langes Hupen im Stau auf der Autobahn (Michael, 2026-11-17)
        if (hoeren && stauD < AUTO_HOEREN_BIS_M && Math.random() < 0.1 * STAU_HUPE_JE_S)
          hupe(Math.min(1, (AUTO_HOEREN_BIS_M - stauD) / (AUTO_HOEREN_BIS_M - AUTO_HOEREN_VOLL_M)) ** 2, 'lang')
        if (hoeren) haltBeginnen(jetztS, !tag, !!(import.meta.env.VITE_S3D_TEST && (window as unknown as { s3dHalt?: boolean }).s3dHalt))
        if (import.meta.env.VITE_S3D_TEST) (window as unknown as { s3dHalte: unknown }).s3dHalte = { orte: halte.map((h) => [Math.round(h.e), Math.round(h.n), Math.round(bestandHoehe(b, h.e, h.n))]), halte: halte.length, gestaut: gestaut.size, verzug: [...verzug.values()].map((x) => Math.round(x.v)), kandidaten: kandidaten.length }
        fussSetzen(jetztS)
        netz.count = zahl
        netz.instanceMatrix.needsUpdate = true
        if (netz.instanceColor) netz.instanceColor.needsUpdate = true
        lkwNetz!.count = lkwZahl
        lkwNetz!.instanceMatrix.needsUpdate = true
        if (lkwNetz!.instanceColor) lkwNetz!.instanceColor.needsUpdate = true
        lkwLichter!.count = lkwZahl; lkwLichter!.instanceMatrix.needsUpdate = true
        lichter!.count = zahl - rundZahl; lichter!.instanceMatrix.needsUpdate = true
        lichterRund!.count = rundZahl; lichterRund!.instanceMatrix.needsUpdate = true
        kleinDoppel!.count = doppelZahl; kleinDoppel!.instanceMatrix.needsUpdate = true
        heckNetz.forEach((hm, i) => { hm.count = heckZahl[i]; hm.instanceMatrix.needsUpdate = true })
        for (const art of AUTO_ARTEN) {
          const n = artNetz[art], l = artLichter[art]
          n.count = artZahl[art]; n.instanceMatrix.needsUpdate = true
          if (n.instanceColor) n.instanceColor.needsUpdate = true
          l.count = artZahl[art] - artRundZahl[art] - (art === 3 ? doppelZahl : 0); l.instanceMatrix.needsUpdate = true
          artRund[art].count = artRundZahl[art]; artRund[art].instanceMatrix.needsUpdate = true
        }
        kegel!.visible = nacht; kegel!.count = nacht ? kegelZahl : 0
        if (nacht) { kegel!.instanceMatrix.needsUpdate = true; if (kegel!.instanceColor) kegel!.instanceColor.needsUpdate = true }
        kegelStoff.opacity = AUTO_KEGEL_HELL * fensterNacht.value
        // das gewählte Auto fährt aus dem Feld (oder in einen Tunnel): nach 30 Bildern ohne es ist die Wahl weg
        if (gewaehlt) {
          const x = sichtbar.find((y) => y.a === gewaehlt)
          if (x) {
            gewaehltFehlt = 0
            // je Bild an die Stelle über dem Fahrzeug im Bild, ohne React; AUTO_KNOPF_UEBER_PX über seiner Mitte, gewählt
            const el = autoKnopfRef.current, eltern = el?.offsetParent as HTMLElement | null
            if (el && eltern) {
              const v = k.wurzel.localToWorld(new THREE.Vector3(x.x, x.y, x.z)).project(k.kamera)
              const rr = k.renderer.domElement.getBoundingClientRect(), er = eltern.getBoundingClientRect()
              const px = rr.left - er.left + ((v.x + 1) / 2) * rr.width, py = rr.top - er.top + ((1 - v.y) / 2) * rr.height - AUTO_KNOPF_UEBER_PX
              el.style.left = `${Math.max(8, Math.min(er.width - 8, px))}px`; el.style.top = `${Math.max(8, py)}px`
              el.style.visibility = v.z < 1 ? 'visible' : 'hidden'
            }
          } else if (++gewaehltFehlt > 30) abwahl()
        }
      }
      k.jeBild.push(schritt)
    })
    return () => {
      weg = true
      if (schritt) { const i = k.jeBild.indexOf(schritt); if (i >= 0) k.jeBild.splice(i, 1) }
      k.wurzel.remove(gruppe); stoff.dispose(); lichtStoff.dispose()
      k.wenn.auto = null; autoEntfernen.current = null; autoAbwahl.current = null; setAutoWahl(null)
      if (netz) { netz.geometry.dispose(); netz.dispose() }
      if (lichter) { lichter.geometry.dispose(); lichter.dispose() }
      if (lichterRund) { lichterRund.geometry.dispose(); lichterRund.dispose() }
      for (const x of [lkwNetz, lkwLichter, kleinDoppel, ...heckNetz, ...artNetz, ...artLichter, ...artRund]) if (x) { x.geometry.dispose(); x.dispose() }
      kegelStoff.map?.dispose(); kegelStoff.dispose(); kegelGeo.dispose(); kegel?.dispose()
      fussAufraeumen?.()
      for (const r of retuschiert) { retuscheZurueck(r.ctx, r.liste); bildNeu(r.bild) }
    }
  }, [autos, b, stufe, knoepfe])
  // Menschen (komponenten/Menschen.ts; Michael, 2026-11-11: «Heisst dass du kannst Taktland tatsächlich bevölkern???», «Gerne gemäss deinen
  // Vorschlägen umsetzen»): mit dem Knopf «Menschen» in den Feldern von 4 km und 1 km Wartende auf den Perrons nach den Ein- und Aussteigenden,
  // Fussgänger auf den Trottoirs der Strassen in Siedlungen nach den Einwohnern (STATPOP) und Wanderer auf den Wanderwegen
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!k || !lage || !menschen || (stufe !== 'ort' && stufe !== 'nah')) return
    let weg = false, schritt: (() => void) | null = null
    const gruppe = new THREE.Group()
    gruppe.name = 'menschen'
    gruppe.userData.bleibt = true
    k.wurzel.add(gruppe)
    const teile = [...b.teile.values()], rand = teile.map((t) => t.rahmen)
    const e0 = Math.min(...rand.map((x) => x.e0)), e1 = Math.max(...rand.map((x) => x.e0 + x.b))
    const n0 = Math.min(...rand.map((x) => x.n1 - x.h)), n1 = Math.max(...rand.map((x) => x.n1))
    const drin = (e: number, n: number) => teile.some((t) => imRaster(t.raster, e, n))
    const form = menschForm(), stoff = new THREE.MeshLambertMaterial({ vertexColors: true }), schirmGeo = schirmForm()
    const netze: THREE.InstancedMesh[] = []
    void Promise.all([
      perronsIn(e0, n0, e1, n1).catch(() => []), perronsLaden().catch(() => []), indexLaden().catch(() => null),
      autosLaden(e0, n0, e1, n1).catch(() => null), wanderwegeLaden(e0, n0, e1, n1).catch(() => null),
    ]).then(([hier, alle, ix, autosDa, wander]) => {
      if (weg) return
      const dwv = new Map((ix?.bahnhoefe ?? []).map((x) => [x.uic, x.dwv]))
      const stehen = wartende(hier, alle, (u) => dwv.get(u) ?? null, PERRON_HOEHER_M).filter((w) => drin(w.e, w.n))
      const geher: Geher[] = []
      // Trottoirs: je Kette der übrigen Strassen innerorts ihre Stücke hintereinander, auf beiden Seiten
      const jeKette = new Map<number, AutoStueck[]>()
      for (const st of autosDa?.stuecke ?? []) if (st.strasse && st.strasse.fuss > 0) { const l = jeKette.get(st.kette) ?? []; l.push(st); jeKette.set(st.kette, l) }
      for (const [nr, liste] of jeKette) {
        liste.sort((a, c) => a.s0 - c.s0)
        const e: number[] = [], n: number[] = []
        for (const st of liste) for (let i = 0; i < st.e.length; i++) { e.push(st.e[i]); n.push(st.n[i]) }
        const w = gehweg(e, n), halb = liste[0].strasse!.breite / 2 + TROTTOIR_M
        geher.push(...geherAuf(w, liste[0].strasse!.fuss, nr, 'strasse', (i) => (menschZufall(nr * 0.3 + i * 4.1) < 0.5 ? -halb : halb)))
      }
      ;(wander?.wege ?? []).forEach((ww, i) => {
        const z = ww.p.length / 2, e = new Float64Array(z), n = new Float64Array(z)
        for (let j = 0; j < z; j++) { e[j] = ww.p[2 * j]; n[j] = ww.p[2 * j + 1] }
        if (e[0] < e0 - 500 || e[0] > e1 + 500 || n[0] < n0 - 500 || n[0] > n1 + 500) return
        geher.push(...geherAuf(gehweg(e, n), WANDERER_JE_KM, 100_000 + i + Math.round(e[0]) % 9973, 'wandern', (j) => (menschZufall(i + j * 1.7) - 0.5)))
      })
      const hoechstens = Math.min(stehen.length + geher.length + 400, hoechstensFelder() === 4 ? 3000 : 9000)
      if (!hoechstens) return
      const oberteil = new THREE.InstancedMesh(form.oberteil, stoff, hoechstens), rest = new THREE.InstancedMesh(form.rest, stoff, hoechstens)
      // Regenschirme (Michael, 2026-11-19: «Wenn es regnet, soll jede dritte Person einen Regenschirm haben»)
      const schirm = new THREE.InstancedMesh(schirmGeo, stoff, hoechstens)
      for (const x of [oberteil, rest, schirm]) { x.count = 0; x.castShadow = true; x.frustumCulled = false; gruppe.add(x); netze.push(x) }
      const farben = Array.from({ length: 997 }, (_, i) => kleidFarbe(i))
      const schirmFarben = Array.from({ length: 997 }, (_, i) => schirmFarbe(i))
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), eins = new THREE.Vector3(1, 1, 1), oben = new THREE.Vector3(0, 1, 0)
      // Ein- und Aussteigen an den offenen Türen der Züge (offeneTueren, Zeiten und Mengen in Menschen.ts): Aussteigende als eigene Figuren, die
      // eine Weile über den Perron gehen; Wartende, die einsteigen, gehen zur Tür und warten erst nach EINSTEIGEN_WIEDER_S wieder (jemand Neues)
      const streu = (t: string) => { let x = 0; for (let i = 0; i < t.length; i++) x = (x * 31 + t.charCodeAt(i)) % 1_000_003; return x }
      const aussteiger = new Map<string, { e: number; n: number; ae: number; an: number; start: number; seite: number; farbe: number }>()
      const einsteiger = new Map<number, { e: number; n: number; start: number; dauer: number }>()
      const versteckt = new Map<number, number>()
      let zuordnenUm = 0
      const ausZahl = (t: OffeneTuer) => Math.floor(menschZufall(streu(t.schluessel) * 0.013 + 0.31) * AUSSTEIGEN_HOECHSTENS)
      schritt = () => {
        const ms = Date.now() + szenenZeit.versatzMs, sek = ms / 1000
        const stunde = jetztImFahrplan({ von: '2000-01-01' }, new Date(ms)).minuten / 60
        const aP = anteilStunde('perron', stunde), aS = anteilStunde('strasse', stunde), aW = anteilStunde('wandern', stunde)
        let zahl = 0, schirme = 0
        const nass = regnet.current
        // id: ein fester Wert je Person, damit dieselbe Person den Schirm behält
        const setzen = (e: number, n: number, z: number, drehung: number, farbe: number, id: number) => {
          v.set((e - lage.cE) / 1000, z / 1000, -(n - lage.cN) / 1000)
          q.setFromAxisAngle(oben, drehung)
          m.compose(v, q, eins)
          oberteil.setMatrixAt(zahl, m); rest.setMatrixAt(zahl, m)
          oberteil.setColorAt(zahl, farben[farbe])
          if (nass && menschZufall(id * 0.371 + 5.9) < SCHIRM_ANTEIL) {
            schirm.setMatrixAt(schirme, m); schirm.setColorAt(schirme, schirmFarben[Math.abs(Math.round(id)) % 997]); schirme++
          }
          zahl++
        }
        const tueren = offeneTueren.current
        for (const t of tueren) {
          const zs = ausZahl(t)
          for (let j = 0; j < zs; j++) {
            const schl = `${t.schluessel}#${j}`
            if (aussteiger.has(schl)) continue
            const ab = TUER_AUF_NACH_S + TUER_BEWEGT_S + j * AUSSTEIGEN_TAKT_S
            if (t.seit < ab || t.seit - ab > AUSSTEIGEN_DAUER_S) continue
            const r = streu(schl)
            aussteiger.set(schl, { e: t.e, n: t.n, ae: t.ae, an: t.an, start: sek - (t.seit - ab), seite: menschZufall(r * 0.007) < 0.5 ? 1 : -1, farbe: r % 997 })
          }
        }
        for (const [schl, a] of aussteiger) {
          const tau = sek - a.start
          if (tau > AUSSTEIGEN_DAUER_S || tau < -5) { aussteiger.delete(schl); continue }
          if (tau < 0 || zahl >= hoechstens) continue
          // zuerst vom Zug weg, dann entlang dem Perron in eine Richtung; wer den Perron verlässt, ist weg
          const d = tau * GEHEN_MS, raus = Math.min(d, AUSSTEIGEN_RAUS_M), laengs = Math.max(0, d - AUSSTEIGEN_RAUS_M) * a.seite
          const pe = a.e + a.ae * raus - a.an * laengs, pn = a.n + a.an * raus + a.ae * laengs
          const pz = perronBei(hier, pe, pn)
          if (pz === null || !drin(pe, pn)) continue
          const de = d < AUSSTEIGEN_RAUS_M ? a.ae : -a.an * a.seite, dn = d < AUSSTEIGEN_RAUS_M ? a.an : a.ae * a.seite
          setzen(pe, pn, pz + PERRON_HOEHER_M + 0.03 * Math.abs(Math.sin(sek * 6 + a.farbe)), Math.atan2(de, -dn), a.farbe, streu(schl))
        }
        // wer einsteigt: Wartende bis EINSTEIGEN_M um eine Tür, wenn die Aussteigenden draussen sind und die Tür noch lange genug offen ist
        if (sek >= zuordnenUm || sek < zuordnenUm - 5) {
          zuordnenUm = sek + 0.5
          for (const t of tueren) {
            if (t.seit < TUER_AUF_NACH_S + TUER_BEWEGT_S + ausZahl(t) * AUSSTEIGEN_TAKT_S + 2) continue
            const st = streu(t.schluessel)
            stehen.forEach((w, i) => {
              if (w.ab >= aP || einsteiger.has(i) || (versteckt.get(i) ?? -Infinity) > sek) return
              if (Math.abs(w.e - t.e) > EINSTEIGEN_M || Math.abs(w.n - t.n) > EINSTEIGEN_M || Math.abs(w.z - t.z) > 2) return
              const d = Math.hypot(w.e - t.e, w.n - t.n)
              if (d > EINSTEIGEN_M || menschZufall(i * 0.77 + st * 0.0011) >= EINSTEIGEN_ANTEIL) return
              const dauer = d / GEHEN_MS
              if (dauer > t.bis - TUER_ZU_VOR_S - 0.5) return
              einsteiger.set(i, { e: t.e, n: t.n, start: sek, dauer })
            })
          }
        }
        stehen.forEach((w, i) => {
          if (zahl >= hoechstens || w.ab >= aP) return
          const ein = einsteiger.get(i)
          if (ein) {
            const tau = sek - ein.start
            if (tau >= ein.dauer) {
              einsteiger.delete(i)
              versteckt.set(i, sek + EINSTEIGEN_WIEDER_S[0] + menschZufall(i * 1.37 + sek * 0.001) * (EINSTEIGEN_WIEDER_S[1] - EINSTEIGEN_WIEDER_S[0]))
              return
            }
            if (tau >= 0) {
              const f = tau / Math.max(0.01, ein.dauer)
              setzen(w.e + (ein.e - w.e) * f, w.n + (ein.n - w.n) * f, w.z + 0.03 * Math.abs(Math.sin(sek * 6 + i)), Math.atan2(ein.e - w.e, -(ein.n - w.n)), w.farbe, i)
              return
            }
            einsteiger.delete(i)
          }
          const bis = versteckt.get(i)
          if (bis !== undefined) {
            if (bis > sek && bis - sek < EINSTEIGEN_WIEDER_S[1] + 10) return
            versteckt.delete(i)
          }
          setzen(w.e, w.n, w.z, w.drehung, w.farbe, i)
        })
        for (const [gi, g] of geher.entries()) {
          if (zahl >= hoechstens) break
          if (g.ab >= (g.art === 'wandern' ? aW : aS)) continue
          const lauf = (((g.s0 + g.ms * sek) % g.weg.L) + g.weg.L) % g.weg.L, s = g.richtung === 1 ? lauf : g.weg.L - lauf
          const p = wegBei(g.weg, s)
          if (!p) continue
          const de = p.de * g.richtung, dn = p.dn * g.richtung
          const e = p.e + p.dn * g.quer, n = p.n - p.de * g.quer
          if (!drin(e, n)) continue
          const z = bestandHoehe(b, e, n)
          if (!Number.isFinite(z)) continue
          // beim Gehen leicht auf und ab (gewählt)
          setzen(e, n, z + 0.03 * Math.abs(Math.sin(sek * 6 + g.s0)), Math.atan2(de, -dn), g.farbe, 50_000 + gi)
        }
        for (const x of [oberteil, rest]) { x.count = zahl; x.instanceMatrix.needsUpdate = true }
        schirm.count = schirme; schirm.instanceMatrix.needsUpdate = true
        if (oberteil.instanceColor) oberteil.instanceColor.needsUpdate = true
        if (schirm.instanceColor) schirm.instanceColor.needsUpdate = true
      }
      k.jeBild.push(schritt)
      if (import.meta.env.VITE_S3D_TEST) (window as unknown as { s3dMenschen: unknown }).s3dMenschen = () => ({ stehen: stehen.length, geher: geher.length, gezeigt: oberteil.count, tueren: offeneTueren.current.length, t0: offeneTueren.current.find((t) => t.seit > 2 && t.seit < 6 && t.bis > 40), aus: aussteiger.size, ein: einsteiger.size, weg: versteckt.size })
    })
    return () => {
      weg = true
      if (schritt) { const i = k.jeBild.indexOf(schritt); if (i >= 0) k.jeBild.splice(i, 1) }
      k.wurzel.remove(gruppe)
      for (const x of netze) x.dispose()
      form.oberteil.dispose(); form.rest.dispose(); schirmGeo.dispose(); stoff.dispose()
    }
  }, [menschen, b, stufe, knoepfe]) // eslint-disable-line react-hooks/exhaustive-deps
  // Wolken aus dem Wettermodell ICON-CH1-EPS von MeteoSchweiz (src/wolken.ts; Michael, 2026-10-28: «Jetzt die Wolken angehen»), mit dem Knopf
  // «Wetter», in der ganzen Schweiz und in der Region; zur gewählten Zeit der Sonne, sonst jetzt
  const [, setWolkenZeile] = useState<string | null>(null)
  const wolkenViertel = stand ? Math.round(stand.zeit.getTime() / 900_000) : -1
  const [jetztTakt, setJetztTakt] = useState(() => Math.floor(Date.now() / 600_000))
  useEffect(() => {
    if (stand) return
    const t = window.setInterval(() => setJetztTakt(Math.floor(Date.now() / 600_000)), 60_000)
    return () => window.clearInterval(t)
  }, [stand])
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!k || !lage || !wolken) { setWolkenZeile(null); return }
    let weg = false
    const gruppe = new THREE.Group()
    gruppe.name = 'wolken'
    gruppe.userData.bleibt = true
    k.wurzel.add(gruppe)
    const rand = [...b.teile.values()].map((t) => t.rahmen)
    const e0 = Math.min(...rand.map((x) => x.e0)), e1 = Math.max(...rand.map((x) => x.e0 + x.b))
    const n0 = Math.min(...rand.map((x) => x.n1 - x.h)), n1 = Math.max(...rand.map((x) => x.n1))
    const weg3: Array<{ dispose: () => void }> = []
    const zeit = stand?.zeit ?? new Date()
    void wolkenLaden().then((w) => {
      if (weg) return
      if (!w) { setWolkenZeile(tr('Wolken: die Prognose von MeteoSchweiz ist hier nicht geladen.')); return }
      const uhr = (ms: number) => new Intl.DateTimeFormat(zahlOrt(), { timeZone: 'Europe/Zurich', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }).format(ms)
      const st = wolkenStunde(w, zeit)
      if (st === null) { setWolkenZeile(tr('Wolken: für {zeit} gibt es keine Prognose, nur für {von} bis {bis}.', { zeit: uhr(zeit.getTime()), von: uhr(w.zeiten[0]), bis: uhr(w.zeiten[w.zeiten.length - 1]) })); return }
      // als Ballen (WolkenBild.ts; Michael, 2026-11-07, zu den flachen Ebenen: «Diese dünnen Wolkenschichten sehen visuell nicht schön aus»,
      // dann «Hört sich genial an - ja bitte»), in echter Höhe, wo es sie für diese Stunde gibt (Michael, 2026-10-29), sonst in den drei Schichten
      const ballen = wolkenBallen(w, st, e0, n0, e1, n1, (e, n, h) => [(e - lage.cE) / 1000, h / 1000, -(n - lage.cN) / 1000], 1 / 1000,
        hoechstens() === 4 ? BALLEN_HOECHSTENS_HANDY : BALLEN_HOECHSTENS, undefined, (e, n) => bestandHoehe(b, e, n))
      if (ballen) { gruppe.add(ballen.netz); weg3.push({ dispose: ballen.weg }) }
      // keine Zeile, wenn alles da ist: Quelle und Zeit stehen in der Anleitung (Michael, 2026-11-06: «Diese Infos braucht es nicht beim
      // Einschalten von Wetter resp Wolken»); eine Lücke bleibt gemeldet
      setWolkenZeile(null)
    })
    return () => {
      weg = true
      k.wurzel.remove(gruppe)
      for (const x of weg3) x.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wolken, b, stufe, zusatz, knoepfe, wolkenViertel, jetztTakt])
  // Regen und Schnee (Niederschlag.ts; Michael, 2026-10-28: «Regen soll aus den Wolken kommen und nicht von viel weiter oben»): laut
  // Wettermodell ICON-CH1 (src/wolken.ts) je Zelle von 2 km, wo und wie stark es fällt, von der untersten gezeichneten Wolke darüber bis
  // zum Boden, über der Schneefallgrenze als Schnee; in jeder Stufe dasselbe Wetter; ohne diese Daten wie bisher die Station über dem ganzen Modell
  const regen = useRef<Niederschlag | null>(null)
  const [, setNiederZeile] = useState<string | null>(null)
  useEffect(() => {
    const k = kern.current
    const lage = k?.wurzel.userData.lage as { cE: number; cN: number } | undefined
    const W = k?.wurzel.userData.weiteKm as number | undefined
    if (!k || !lage || !W || !windAn) { regnet.current = false; niederModell(undefined); setNiederZeile(null); return }
    let tief = Infinity, hoch = -Infinity
    for (const t of b.teile.values()) t.h.forEach((h, q) => { if (h === KEINE_HOEHE) return; const w = t.wasser?.[q], z = w !== undefined && !Number.isNaN(w) ? Math.max(h, w) : h; if (z < tief) tief = z; if (z > hoch) hoch = z })
    if (tief === Infinity) return
    const rand = [...b.teile.values()].map((t) => t.rahmen)
    const e0 = Math.min(...rand.map((x) => x.e0)), e1 = Math.max(...rand.map((x) => x.e0 + x.b))
    const n0 = Math.min(...rand.map((x) => x.n1 - x.h)), n1 = Math.max(...rand.map((x) => x.n1))
    const ns = niederschlagBauen()
    ns.gruppe.userData.bleibt = true
    k.wurzel.add(ns.gruppe)
    regen.current = ns
    const zuX = (e: number) => (e - lage.cE) / 1000, zuZ = (n: number) => -(n - lage.cN) / 1000
    const boden = (x: number, z: number) => bestandHoehe(b, lage.cE + x * 1000, lage.cN - z * 1000) / 1000
    const flaeche = ((e1 - e0) / 1000) * ((n1 - n0) / 1000)
    // ein Regenstrich etwa 1,2 % der Breite des Modells lang
    const strich = W * 0.012
    // seit die Wolken in jeder Stufe stehen (2026-10-29), beginnt der Regen auch in den Feldern an der Wolke
    const deckel = Infinity
    let weg = false
    const zeit = stand?.zeit ?? new Date()
    const station = () => {
      // die Station: gleichmässig über dem ganzen Modell, von der tiefen Wolkenschicht oder 300 m über dem höchsten Punkt
      const oben = Math.min(deckel, Math.max(WOLKEN_HOEHE_M[0], hoch + 300) / 1000)
      ns.setzen(nieder ? [{ x0: zuX(e0), x1: zuX(e1), z0: zuZ(n1), z1: zuZ(n0), oben, staerke: nieder.staerke,
        schneeAb: nieder.art === 'schnee' ? -Infinity : Infinity }] : [], boden, flaeche, strich)
      regnet.current = nieder?.art === 'regen'
      niederModell(undefined); setNiederZeile(null)
    }
    void wolkenLaden().then((w) => {
      if (weg) return
      const st = w ? wolkenStunde(w, zeit) : null
      if (!w || st === null || !w.nieder) { station(); return }
      const s = w.ix.schritt_m, saeulen: Saeule[] = []
      let regenSumme = 0, schneeSumme = 0
      for (let ze = Math.floor(e0 / s) * s; ze < e1; ze += s) {
        for (let zn = Math.floor(n0 / s) * s; zn < n1; zn += s) {
          const a0 = Math.max(e0, ze), a1 = Math.min(e1, ze + s), b0 = Math.max(n0, zn), b1 = Math.min(n1, zn + s)
          if (a1 <= a0 || b1 <= b0) continue
          const me = (a0 + a1) / 2, mn = (b0 + b1) / 2
          const nd = niederschlagBei(w, st, me, mn)
          if (!nd || nd.mm < NASS_AB_MM) continue
          // die Stärke wie bei der Prognose der Station (voll ab 4 mm in der Stunde)
          const staerke = staerkeAus(nd.mm / 2)
          // die unterste gezeichnete Wolke über dem Boden dieser Zelle, sonst die unterste Schicht über dem Boden
          const grund = bestandHoehe(b, me, mn)
          let obenM: number | undefined
          const j3 = wolken3dStunde(w, st), z3 = w.ix.wolken3d
          if (j3 !== null && z3) {
            // die Unterkante der untersten Wolke in echter Höhe über dem Boden
            for (let k = 0; k < z3.stufen && obenM === undefined; k++) {
              const unterkante = z3.unten_m + k * z3.schritt_m
              if (unterkante + z3.schritt_m <= grund) continue
              if ((bewoelkung3d(w, j3, k, me, mn) ?? 0) >= 0.1) obenM = Math.max(grund + 50, unterkante)
            }
          }
          if (obenM === undefined) {
            const ueber = WOLKEN_HOEHE_M.filter((hm) => hm > grund + 50)
            const mitWolke = ueber.find((hm) => (bewoelkung(w, st, WOLKEN_HOEHE_M.indexOf(hm), me, mn) ?? 0) >= 0.1)
            obenM = mitWolke ?? ueber[0] ?? grund + 300
          }
          const schneeAb = nd.schneeAbM === null ? Infinity : nd.schneeAbM / 1000
          saeulen.push({ x0: zuX(a0), x1: zuX(a1), z0: zuZ(b1), z1: zuZ(b0), oben: Math.min(deckel, obenM / 1000), staerke, schneeAb })
          const anteil = ((a1 - a0) * (b1 - b0)) / 1e6 / flaeche
          if (nd.schneeAbM !== null && grund >= nd.schneeAbM) schneeSumme += staerke * anteil; else regenSumme += staerke * anteil
        }
      }
      ns.setzen(saeulen, boden, flaeche, strich)
      regnet.current = regenSumme > 0.002
      // fürs Geräusch der Mittel über das Modell, Regen vor Schnee
      niederModell(regenSumme > 0.002 ? { art: 'regen', staerke: Math.min(1, regenSumme) } : schneeSumme > 0.002 ? { art: 'schnee', staerke: Math.min(1, schneeSumme) } : null)
      // ebenso ohne Zeile (Michael, 2026-11-06)
      setNiederZeile(null)
    })
    let alt = performance.now()
    const mitte = new THREE.Vector3(), auge = new THREE.Vector3()
    const schritt = () => {
      const t = performance.now()
      const cam = k.renderer.xr.isPresenting ? k.renderer.xr.getCamera() : k.kamera
      mitte.set(((e0 + e1) / 2 - lage.cE) / 1000, (tief + hoch) / 2000, -((n0 + n1) / 2 - lage.cN) / 1000).applyMatrix4(k.wurzel.matrixWorld)
      auge.setFromMatrixPosition(cam.matrixWorld)
      // in der Brille die Stelle des Auges im Modell: dort werden die Striche mit dem Abstand kürzer (Niederschlag.ts, BRILLE_*)
      const lokal = k.renderer.xr.isPresenting ? ns.gruppe.worldToLocal(auge.clone()) : null
      // schräg im Wind: derselbe Wind wie bei den Bäumen (Mittel der vier Windhosen, voll ab BAUM_WIND_VOLL_KMH)
      ns.windSetzen(BAUM_WIND.uRichtung.value.x, BAUM_WIND.uRichtung.value.y, NIEDER_WIND.staerke)
      ns.schritt(Math.min(0.1, (t - alt) / 1000), mitte.distanceTo(auge) / (W * k.wurzel.scale.x),
        lokal ? { x: lokal.x, y: lokal.y, z: lokal.z, breite: W } : undefined,
        lokal ? undefined : k.kamera.position.distanceTo(k.steuerung.target) / (W * k.wurzel.scale.x))
      alt = t
    }
    k.jeBild.push(schritt)
    return () => {
      weg = true
      k.wurzel.remove(ns.gruppe); ns.entsorgen(); regen.current = null; regnet.current = false
      const i = k.jeBild.indexOf(schritt); if (i >= 0) k.jeBild.splice(i, 1)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [windAn, b, stufe, zusatz, knoepfe, wolkenViertel, jetztTakt, nieder?.art, nieder?.staerke])
  // der eigene Standort als karminroter Punkt mit weissem Rand auf dem Gelände, durch Berge hindurch sichtbar; nur wo er im Modell
  // liegt (nach dem Bau des Modells, darum hier und mit dessen Abhängigkeiten)
  useEffect(() => {
    const k = kern.current
    if (!k || !standort) return
    const { e, n } = standort
    if (![...b.teile.values()].some((t) => imRaster(t.raster, e, n))) return
    const z = bestandHoehe(b, e, n)
    const lage = k.wurzel.userData.lage as { cE: number; cN: number } | undefined
    if (!lage || !Number.isFinite(z)) return
    const c = document.createElement('canvas'); c.width = c.height = 64
    const x = c.getContext('2d')!
    x.fillStyle = 'rgba(168,16,46,0.25)'; x.beginPath(); x.arc(32, 32, 31, 0, Math.PI * 2); x.fill()
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(32, 32, 17, 0, Math.PI * 2); x.fill()
    x.fillStyle = '#a8102e'; x.beginPath(); x.arc(32, 32, 12, 0, Math.PI * 2); x.fill()
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false }))
    // in der Brille in Metern wie die Schilder (sprites() in der Szene)
    sp.userData = { b: 0.05, h: 0.05, verhaeltnis: 1, brilleM: 0.02 }
    sp.scale.set(0.05, 0.05, 1)
    sp.position.set((e - lage.cE) / 1000, z / 1000, -(n - lage.cN) / 1000)
    sp.renderOrder = 6
    const gruppe = new THREE.Group()
    gruppe.name = 'standort'
    gruppe.userData.bleibt = true
    gruppe.add(sp)
    k.wurzel.add(gruppe)
    if (k.inBrille()) k.jeBild[0]()
    return () => { k.wurzel.remove(gruppe); t.dispose(); sp.material.dispose() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [standort, b, stufe, zusatz, knoepfe])
  useEffect(() => {
    welt.current?.setzeWahl(wahl)
    const k = kern.current
    if (k?.inBrille()) {
      k.tafelSetzen(meldung ? [meldung.split(': ')[0], ...(meldung.split(': ')[1] ? [meldung.split(': ').slice(1).join(': ')] : [])]
        : info && wahl ? [...info, tr('Nochmals Abzug: eintauchen')] : stufe === 'nah' ? [tr('Greiftaste: zurück')] : null)
    }
  }, [wahl, info, stufe, b, meldung])
  return (
    <div ref={huelle} className="absolute inset-0 touch-none">
      {grafikWeg && (
        <p role="status" className="absolute inset-x-2 top-12 z-10 rounded-lg bg-white/95 p-2 text-xs font-medium dark:bg-sbb-midnight/95">
          {tr('Die Grafik des Geräts hat aufgegeben, wohl weil ihr der Speicher ausging. Lade die Seite neu und wähle ein kleineres Modell.')}
        </p>
      )}
      {/* Züge und Schiffe sind laut Fahrplan, nicht live: das steht beim Bild, solange sie zu sehen sind; oben rechts, eng untereinander, damit
          sie nicht ins Bild ragen und «Eintauchen» oben links frei bleibt (Michael, 2026-10-28: «Die Hinweise oben links sollen weiter oben stehen») */}
      {(zugZeile || schiffZeile) && (
        // links unter der Suche, nicht mehr oben rechts: auf dem Handy lag «In den Führerstand nach …» dort unter dem Suchfeld und den zwei Spalten der
        // Symbole (Michael, 2026-11-14, Bildschirmfotos aus Bern); unter «Eintauchen», das auf dem Handy unter der Suche steht
        <div className={'pointer-events-none absolute left-2 flex max-w-[60%] flex-col items-start gap-0.5 text-left ' + (istDesktop() ? 'top-24' : 'top-[7.25rem]')}>
          {zugZeile && (
            <p className="rounded bg-white/85 px-1.5 py-0.5 text-[11px] leading-tight text-sbb-black dark:bg-sbb-midnight/85 dark:text-sbb-white">{zugZeile}</p>
          )}
          {/* der Link zum Bahnhof ist weg (Michael, 2026-11-08: «Infos zum Bahnhof entfernen») */}
          {/* «In den Führerstand nach …» ist seit 2026-11-14 der rote Knopf im Schild des Zugs */}
          {schiffZeile && (
            <p className="rounded bg-white/85 px-1.5 py-0.5 text-[11px] leading-tight text-sbb-black dark:bg-sbb-midnight/85 dark:text-sbb-white">{schiffZeile}</p>
          )}
        </div>
      )}
      {/* keine Zeilen zum Wetter im Bild (Michael, 2026-11-08: «Wetterinfos alle weg»); was fehlt, steht in der Anleitung */}
      {autoWahl && (
        <div ref={autoKnopfRef} className="absolute z-10 flex -translate-x-1/2 -translate-y-full gap-2 whitespace-nowrap" style={{ left: '50%', top: '50%', visibility: 'hidden' }}>
          <button type="button" onClick={() => autoEntfernen.current?.()}
            className="rounded-lg bg-sbb-red px-3 py-1.5 text-sm font-bold text-white shadow">{autoWahl === 'Lastwagen' ? tr('Lastwagen entfernen') : tr('Auto entfernen')}</button>
          <button type="button" onClick={() => autoAbwahl.current?.()}
            className="rounded-lg border border-sbb-metal bg-white px-3 py-1.5 text-sm text-sbb-black shadow dark:bg-sbb-midnight dark:text-sbb-white">{tr('Abbrechen')}</button>
        </div>
      )}
    </div>
  )
}

/** höchstens so viele Stücke kennt der Schnitt am Rand */
const RAND_HOECHSTENS = 16
/** Züge am Rand des Modells: was über die Kante ragt, schneidet der Shader ab, statt den ganzen Zug wegzulassen (Michael, 2026-11-06:
 *  «Ist es möglich, dass der Zug gemäß der Kante stufenlos verschwindet und nicht als ganzes Objekt?»). Die Rechtecke der Stücke im Raum des
 *  Modells (km, x Osten, z Süden), die Lage der Ecken nach instanceMatrix, ohne die Matrix der Gruppe (die Züge liegen direkt im Modell) */
function randSchnitt(material: THREE.Material, b: Bestand, lage: { cE: number; cN: number }) {
  const rechtecke = [...b.teile.values()].slice(0, RAND_HOECHSTENS).map(({ rahmen: r }) =>
    new THREE.Vector4((r.e0 - lage.cE) / 1000, -(r.n1 - lage.cN) / 1000, (r.e0 + r.b - lage.cE) / 1000, -(r.n1 - r.h - lage.cN) / 1000))
  while (rechtecke.length < RAND_HOECHSTENS) rechtecke.push(new THREE.Vector4(0, 0, -1, -1))
  const quelle = String(material.onBeforeCompile), vorher = material.onBeforeCompile.bind(material)
  material.onBeforeCompile = (sh, r) => {
    vorher(sh, r)
    sh.uniforms.randStuecke = { value: rechtecke }
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRand;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 randP = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
      randP = instanceMatrix * randP;
      #endif
      vRand = randP.xz;`)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vRand;\nuniform vec4 randStuecke[${RAND_HOECHSTENS}];`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      bool randDrin = false;
      for (int i = 0; i < ${RAND_HOECHSTENS}; i++) {
        vec4 q = randStuecke[i];
        if (vRand.x >= q.x && vRand.x <= q.z && vRand.y >= q.y && vRand.y <= q.w) randDrin = true;
      }
      if (!randDrin) discard;`)
  }
  material.customProgramCacheKey = () => `rand${RAND_HOECHSTENS}:${material.type}:${quelle}`
}

/** die Gebäude im Rechteck als Netze (je Kachel eines), in Kilometern um die Mitte, Höhe ungestreckt; nur die Dreiecke mit ihrer
 *  Mitte im Rechteck: eine Kachel von 500 m reicht oft über den Rand des Modells (Michael, 2026-10-21: «stimmen die
 *  Gebäudeeinblendungen nicht mit den Kacheln überein», sie standen neben dem Sockel in der Luft) */
function gebaeudeNetz(kacheln: GebaeudeKachel[], cE: number, cN: number, e0: number, n0: number, e1: number, n1: number,
  bilder: Array<{ rahmen: { e0: number; n1: number; b: number; h: number }; textur: THREE.Texture; retusche?: Retusche[] }> = [], decken: Decke[] = []) {
  const material = gebaeudeMaterial()
  // die Dächer mit dem Luftbild des Geländes darunter (Michael, 2026-11-06: «Bitte mal 1 und 3 machen», 1: Luftbild auf die Dächer):
  // dieselbe Textur wie der Boden, je Stück des Bestands ein Netz; was in keinem Stück liegt, behält die Farbe der Daten
  const daecher = bilder.map(() => ({ pos: [] as number[], uv: [] as number[] }))
  // Dächer über einer retuschierten Brücke (gedeckte Brücken wie die Kapellbrücke) mit eigenem Bild aus dem Luftbild vor der Retusche, sonst hätten
  // sie ein Dach aus Wasser; der Boden bleibt retuschiert (Michael, 2026-11-08: «Kannst du das Dach der Kapellbrücke realistisch umsetzen?»)
  const ueberBruecke = bilder.map(() => ({ pos: [] as number[], en: [] as number[] }))
  const retuschiert = (i: number, e: number, n: number) => {
    const { rahmen: r, retusche } = bilder[i]
    if (!retusche?.length) return false
    const px = (bilder[i].textur.image as HTMLCanvasElement).width / r.b, x = Math.floor((e - r.e0) * px), y = Math.floor((r.n1 - n) * px)
    return retusche.some((q) => {
      if (x < q.x || y < q.y || x >= q.x + q.vor.width || y >= q.y + q.vor.height) return false
      const o = ((y - q.y) * q.vor.width + (x - q.x)) * 4
      return q.vor.data[o] !== q.nach.data[o] || q.vor.data[o + 1] !== q.nach.data[o + 1] || q.vor.data[o + 2] !== q.nach.data[o + 2]
    })
  }
  const netze = kacheln.filter((g) => g.e0 < e1 && g.e0 + 500 > e0 && g.n0 < n1 && g.n0 + 500 > n0).flatMap((g) => {
    const n = g.ecken.length / 3
    const farben = gebaeudeFarben(g)
    const pos: number[] = [], farbe: number[] = [], ohne: number[] = []
    for (let d = 0; d + 2 < n; d += 3) {
      let me = 0, mn = 0
      for (let q = d; q < d + 3; q++) { me += g.ecken[q * 3] / 30; mn += g.ecken[q * 3 + 2] / 30 }
      me += g.e0; mn += g.n0
      if (me < e0 || me > e1 || mn < n0 || mn > n1) continue
      // über einer Decke ist das Luftbild darunter anthrazit (komponenten/Decken.ts), dort bleibt die Farbe der Daten
      const dach = !istWandFarbe(g.farben, d) && !unterDecke(decken, me, mn) ? bilder.findIndex(({ rahmen: r }) => me >= r.e0 && me < r.e0 + r.b && mn <= r.n1 && mn > r.n1 - r.h) : -1
      const dachUeberBruecke = dach >= 0 && retuschiert(dach, me, mn)
      for (let q = d; q < d + 3; q++) {
        const e = g.e0 + g.ecken[q * 3] / 10, nn = g.n0 + g.ecken[q * 3 + 2] / 10
        const x = (e - cE) / 1000, y = (g.h0 + g.ecken[q * 3 + 1]) / 10 / 1000, z = -(nn - cN) / 1000
        if (dach >= 0 && dachUeberBruecke) {
          ueberBruecke[dach].pos.push(x, y, z)
          ueberBruecke[dach].en.push(e, nn)
          continue
        }
        if (dach >= 0) {
          const r = bilder[dach].rahmen
          daecher[dach].pos.push(x, y, z)
          daecher[dach].uv.push((e - r.e0) / r.b, 1 - (r.n1 - nn) / r.h)
          continue
        }
        pos.push(x, y, z)
        farbe.push(LINEAR[farben[q * 3]], LINEAR[farben[q * 3 + 1]], LINEAR[farben[q * 3 + 2]])
        ohne.push(g.art[q] === 1 ? 1 : 0)
      }
    }
    if (!pos.length) return []
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3))
    geo.setAttribute('aOhne', new THREE.Float32BufferAttribute(ohne, 1))
    geo.computeVertexNormals()
    gebaeudeFlaechen(geo, 1000)
    const m = new THREE.Mesh(geo, material)
    m.castShadow = m.receiveShadow = true
    return [m]
  })
  daecher.forEach(({ pos, uv }, i) => {
    if (!pos.length) return
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geo.computeVertexNormals()
    // die Textur gehört dem Boden: nicht mit dem Dach wegräumen (userData.fremdeTextur)
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: bilder[i].textur, side: THREE.DoubleSide }))
    m.userData.fremdeTextur = true
    m.castShadow = m.receiveShadow = true
    netze.push(m)
  })
  // je Bild ein kleines eigenes Bild über alle Dächer über Brücken: der Ausschnitt des Bilds, darauf das Rechteck vor jeder Retusche, das früheste zuletzt
  ueberBruecke.forEach(({ pos, en }, i) => {
    if (!pos.length) return
    const { rahmen: r, retusche, textur } = bilder[i], quelle = textur.image as HTMLCanvasElement, px = quelle.width / r.b
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (let q = 0; q < en.length; q += 2) {
      const x = (en[q] - r.e0) * px, y = (r.n1 - en[q + 1]) * px
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
    }
    x0 = Math.max(0, Math.floor(x0) - 2); y0 = Math.max(0, Math.floor(y0) - 2)
    x1 = Math.min(quelle.width, Math.ceil(x1) + 2); y1 = Math.min(quelle.height, Math.ceil(y1) + 2)
    const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0)
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.drawImage(quelle, x0, y0, w, h, 0, 0, w, h)
    for (const q of [...(retusche ?? [])].reverse()) ctx.putImageData(q.vor, q.x - x0, q.y - y0)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = textur.colorSpace
    t.anisotropy = textur.anisotropy
    const uv: number[] = []
    for (let q = 0; q < en.length; q += 2) uv.push(((en[q] - r.e0) * px - x0) / w, 1 - ((r.n1 - en[q + 1]) * px - y0) / h)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geo.computeVertexNormals()
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }))
    m.userData.eigeneTextur = true
    m.castShadow = m.receiveShadow = true
    netze.push(m)
  })

  return netze
}

/** der Kasten um das Gelände eines Bestands im Raum des Modells (km, y oben, Norden nach −z) */
function kastenUm(b: Bestand, lage: { cE: number; cN: number }) {
  let tief = Infinity, hoch = -Infinity
  for (const t of b.teile.values()) t.h.forEach((h, q) => { if (h === KEINE_HOEHE) return; const w = t.wasser?.[q], z = w !== undefined && !Number.isNaN(w) ? Math.max(h, w) : h; if (z < tief) tief = z; if (z > hoch) hoch = z })
  const rand = [...b.teile.values()].map((t) => t.rahmen)
  const e0 = Math.min(...rand.map((x) => x.e0)), e1 = Math.max(...rand.map((x) => x.e0 + x.b))
  const n0 = Math.min(...rand.map((x) => x.n1 - x.h)), n1 = Math.max(...rand.map((x) => x.n1))
  if (tief === Infinity) return undefined
  return new THREE.Box3(new THREE.Vector3((e0 - lage.cE) / 1000, tief / 1000 - 0.01, -(n1 - lage.cN) / 1000),
    new THREE.Vector3((e1 - lage.cE) / 1000, hoch / 1000 + 0.01, -(n0 - lage.cN) / 1000))
}

/** die Bäume im Rechteck als ein InstancedMesh, der Fuss auf dem Gelände des Bestands */
/** höchstens so viele gezeichnete Waldbäume in einem Modell, auf dem Handy weniger; eine Annahme zur Grafik, nicht gemessen */
/** in der Brille noch weniger: sie zeichnet jedes Bild zweimal, je Auge, dazu den Schatten, auf der Grafik eines Handys
 *  (Michael, 2026-10-22: nach dem Eintauchen ins Feld von 4 km stand die Brille; 121'193 Bäume am Gantrisch, je 20 Dreiecke);
 *  ebenso eine Annahme, nicht auf der Brille gemessen */
/**
 * Bäume im Wind (Michael, 2026-11-10: Vorschlag «Bäume, die sich im Wind bewegen, je nach gemessenem Wind der Windhosen», gewählt): jede Krone neigt
 * sich in die Richtung, in die der Wind weht, und wiegt hin und her, je mehr Wind, desto mehr und schneller; ganz ab BAUM_WIND_VOLL_KMH, still ohne
 * Messung. Der Wind ist das Mittel der vier Windhosen (MeteoSchweiz); wie ein Baum sich bewegt, ist gezeichnet, nicht gemessen (Mass und Takt gewählt).
 * Der Schatten bewegt sich nicht mit.
 */
const BAUM_WIND_VOLL_KMH = 45
/** Regen und Schnee schräg mit den Böen (Michael, 2026-11-16: «Bitte die Böen mitzählen»): das Mittel aus mittlerem Wind und Böenspitze, voll ab
 *  BAUM_WIND_VOLL_KMH (gewählt); die Bäume bleiben beim mittleren Wind */
const NIEDER_WIND = { staerke: 0 }
const BAUM_WIND = { uZeit: { value: 0 }, uWind: { value: 0 }, uRichtung: { value: new THREE.Vector2(1, 0) } }
function baumWiegen(stoff: THREE.Material) {
  stoff.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, BAUM_WIND)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZeit; uniform float uWind; uniform vec2 uRichtung;')
      .replace('#include <project_vertex>', `#ifdef USE_INSTANCING
      {
        float hBaum = length(instanceMatrix[1].xyz);
        float phase = instanceMatrix[3].x * 3700.0 + instanceMatrix[3].z * 2900.0;
        // Neigung, Wiegen, Flattern und Böen als Anteil der Baumhöhe an der Spitze bei vollem Wind (gewählt; bis 2026-11-11 etwa ein Viertel
        // davon, Michael: «die Bäume bewegen sich nicht... schau mal»: bei 25 km/h schwankte ein Baum von 15 m um 15 cm)
        float wiegen = sin(uZeit * (1.6 + 2.0 * uWind) + phase);
        float flattern = sin(uZeit * 5.3 + phase * 1.7);
        float boe = 0.5 + 0.5 * sin(uZeit * 0.37 + phase * 0.21);
        float biegen = position.y * position.y * hBaum * uWind * (0.05 + 0.07 * wiegen + 0.02 * flattern + 0.04 * boe);
        transformed += inverse(mat3(instanceMatrix)) * (vec3(uRichtung.x, 0.0, uRichtung.y) * biegen);
      }
      #endif
      #include <project_vertex>`)
  }
  stoff.customProgramCacheKey = () => 'baumWind'
}
const BAUM_HOECHSTENS = 1_200_000, BAUM_HOECHSTENS_HANDY = 300_000, BAUM_HOECHSTENS_BRILLE = 50_000
const baumHoechstens = (brille: boolean) => (brille ? BAUM_HOECHSTENS_BRILLE : hoechstens() === 4 ? BAUM_HOECHSTENS_HANDY : BAUM_HOECHSTENS)
function baumNetz(kacheln: BaumKachel[], b: Bestand, cE: number, cN: number, e0: number, n0: number, e1: number, n1: number, brille = false,
  laub: (e: number, n: number) => number | null = () => null) {
  const liste: Array<[number, number, number, number, number, number]> = []
  // zu viele Bäume für die Grafik: der gezeichnete Wald wird lichter, Einzelbäume bleiben alle (BAUM_HOECHSTENS)
  let wald = 0
  for (const k of kacheln) for (let i = 0; i < k.art.length; i++) if (k.art[i] > 0) wald++
  const grenze = baumHoechstens(brille), jeder = Math.max(1, Math.ceil(wald / grenze))
  let w = 0
  for (const k of kacheln) {
    for (let i = 0; i < k.art.length; i++) {
      if (k.art[i] > 0 && w++ % jeder) continue
      const e = k.e0 + k.lage[i * 2] / 10, n = k.n0 + k.lage[i * 2 + 1] / 10
      if (e < e0 || e > e1 || n < n0 || n > n1) continue
      liste.push([e, n, k.art[i], k.farben[i * 3], k.farben[i * 3 + 1], k.farben[i * 3 + 2]])
    }
  }
  if (!liste.length) return []
  // Laubbaum mit runder Krone, Nadelbaum als schlanker Kegel, nach der Höhe über Meer (istNadel in src/baumart.ts, eine Annahme)
  const kugel = new THREE.IcosahedronGeometry(0.5, 0)
  kugel.scale(1, 0.85, 1); kugel.translate(0, 0.5, 0)
  nurKrone(kugel); kugel.deleteAttribute('uv')
  kugel.setIndex([...Array(kugel.getAttribute('position').count).keys()])
  // dazu Stamm und Äste für den Winter (aeste in Laub.ts; Michael, 2026-12-06)
  const krone = mergeGeometries([kugel, aeste(0, 0.9, 0.5)])!
  const kegel = new THREE.ConeGeometry(0.5, 1, 7, 1)
  kegel.translate(0, 0.5, 0)
  const stoff = new THREE.MeshLambertMaterial()
  baumWiegen(stoff)
  // die Laubbäume durchs Jahr (komponenten/Laub.ts; Michael, 2026-11-16), mit dem Schatten ihrer Äste; die Höhe über Meer ist y · 1000 + 0,5
  const laubStoff = new THREE.MeshLambertMaterial()
  baumWiegen(laubStoff); laubSaison(laubStoff, 1, 1000, 0.5)
  const hoehen = liste.map(([e, n]) => bestandHoehe(b, e, n))
  const nadel = liste.map(([e, n, art], i) => istNadel(e, n, hoehen[i], art > 0, laub(e, n)))
  const anzahlNadel = nadel.filter(Boolean).length
  const netze = [new THREE.InstancedMesh(krone, laubStoff, liste.length - anzahlNadel), new THREE.InstancedMesh(kegel, stoff, anzahlNadel)]
  netze[0].customDepthMaterial = laubSchatten(1, 1000, 0.5)
  const zahl = [0, 0]
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Quaternion(), c = new THREE.Color()
  const oben = new THREE.Vector3(0, 1, 0)
  liste.forEach(([e, n, art, r, g, bl], i) => {
    const [hoeheArt, radiusArt] = BAUM_FORM[art] ?? BAUM_FORM[0]
    const j = nadel[i] ? 1 : 0, netz = netze[j], radius = radiusArt * (nadel[i] ? NADEL_BREITE : 1), hoehe = hoeheArt * (nadel[i] ? NADEL_HOEHE : 1)
    // je Baum bis 25 % grösser oder kleiner, immer gleich
    const z = Math.sin(e * 12.9898 + n * 78.233) * 43758.5453, f = 0.75 + 0.5 * (z - Math.floor(z))
    v.set((e - cE) / 1000, (hoehen[i] - 0.5) / 1000, -(n - cN) / 1000)
    s.set((2 * radius * f) / 1000, (hoehe * f) / 1000, (2 * radius * f) / 1000)
    q.setFromAxisAngle(oben, f * 20)
    netz.setMatrixAt(zahl[j], m.compose(v, q, s))
    netz.setColorAt(zahl[j], c.setRGB(LINEAR[r], LINEAR[g], LINEAR[bl]))
    zahl[j]++
  })
  for (const netz of netze) {
    netz.instanceMatrix.needsUpdate = true
    if (netz.instanceColor) netz.instanceColor.needsUpdate = true
    netz.computeBoundingSphere()
    netz.castShadow = true
  }
  return netze.filter((x) => x.count > 0)
}

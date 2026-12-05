import { SPIELE, type Spiel } from '../spiele'
import { nichtGezaehlt } from '../zaehlen'
import { useDunkel } from '../einstellungen'

/**
 * Übersicht unter «Spiele» (Michael, 2026-10-02): jedes Spiel als Bild-Knopf mit Titel, zwei Spalten
 * (Michael, 2026-10-10: «kein beschreibender Text mehr und auch nicht Spielen mit dem roten Pfeil»), die übrigen als
 * stille Platzhalter ohne Knopf. Die Liste steht in src/spiele.ts.
 */
export function Spiele() {
  return (
    <div className="px-4 pb-4">
      <h1 className="mt-6 text-2xl font-bold tracking-tight">Spiele</h1>
      <p className="mt-2 leading-relaxed">
        Entdecke Taktland spielerisch. Hier findest du «Probefahren», Geo, «Wo fahre ich?», das «Fahrplan-Puzzle», das Puzzle, «Reisedauer», das Quartett, das Linien-Domino, Memory, das Duell und die Bahnhofsuche; weitere Spiele
        rund um die Bahn in der Schweiz folgen.
      </p>
      {/* der eigene Verlauf (Michael, 2026-12-04: «Das mit der Lernverlauf … sollte … auf jeden fall bei den Spielen erwähnt werden … Denn das hebt
          die Motivation sicherlich deutlich») */}
      <p className="mt-2 leading-relaxed">
        <b>Dein Verlauf:</b> Nach jeder Partie siehst du deine höchste und tiefste Punktzahl und ob du besser wirst als bei den Partien davor.
        Nur auf diesem Gerät gespeichert.
      </p>
      {/* zwei Spalten, zwei Zeilen: jedes Spiel ein Bild mit Titel, das Bild ist der Knopf (Michael, 2026-10-10) */}
      <ul className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {SPIELE.filter((s) => !s.nichtInUebersicht && (s.status === 'spielbereit' || (s.status === 'im-bau' && s.bild))).map((s) => <Karte key={s.id} spiel={s} />)}
      </ul>
      {/* Platzhalter schmal, damit das Spielbare die Hauptsache bleibt (Michael, 2026-10-03) */}
      {SPIELE.some((s) => s.status === 'im-bau' && !s.bild) && (
        <>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {SPIELE.filter((s) => s.status === 'im-bau' && !s.bild).map((s) => <Karte key={s.id} spiel={s} />)}
          </ul>
          <p className="mt-2 text-sm text-sbb-metal dark:text-sbb-storm">
            Weitere Spiele für Taktland sind in Vorbereitung.
          </p>
        </>
      )}
    </div>
  )
}

function Karte({ spiel, klasse = '' }: { spiel: Spiel; klasse?: string }) {
  const dunkelNun = useDunkel()
  if (spiel.nurEigene && !nichtGezaehlt()) return null
  // im Bau mit eigenem Bild (das Bild sagt «Im Bau»): eine Kachel wie die anderen, aber ohne Link und gedämpft; auf den eigenen Geräten
  // (taktland.ch/?nichtzaehlen) führt sie zum Spiel (Michael, 2026-11-26: «wäre super, wenn diese inaktiv bleibt für andere und für mich so aktiviert
  // wie der aktuelle Button im Bau öffnen»)
  if (spiel.status === 'im-bau' && spiel.bild && !(spiel.adresse && nichtGezaehlt())) {
    return (
      <li className={`flex ${klasse}`} aria-label={`${spiel.titel}, im Bau`}>
        <div className="kachel flex w-full cursor-default flex-col overflow-hidden">
          <picture>
            <img src={dunkelNun && spiel.bild.dunkel ? spiel.bild.dunkel : spiel.bild.hell} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover opacity-80" />
          </picture>
          <h2 className="px-3 py-2.5 text-lg font-bold leading-tight tracking-tight text-sbb-metal dark:text-sbb-storm">{spiel.titel}</h2>
        </div>
      </li>
    )
  }
  if ((spiel.status === 'spielbereit' || spiel.bild) && spiel.adresse) {
    // die ganze Kachel führt zum Spiel: oben das Bild, darunter nur der Titel; die Beschreibung steht beim Spiel
    return (
      <li className={`flex ${klasse}`}>
        <a href={spiel.adresse} className="kachel kachel-link flex w-full flex-col overflow-hidden">
          {spiel.bild && (
            <picture>
              {/* der Titel steht darunter, das Bild ist nur Schmuck */}
              <img src={dunkelNun && spiel.bild.dunkel ? spiel.bild.dunkel : spiel.bild.hell} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
            </picture>
          )}
          <h2 className="px-3 py-2.5 text-lg font-bold leading-tight tracking-tight">{spiel.titel}</h2>
        </a>
      </li>
    )
  }
  // im Bau: nicht anklickbar, gedämpft, eine schmale Zeile mit einem Gleis, das am Prellbock endet; auf den eigenen Geräten (taktland.ch/?nichtzaehlen)
  // führt sie doch zum Spiel, zum Weiterentwickeln (Michael, 2026-11-22: «Ich komme aber mit dem Link nicht zum Spiel»)
  if (spiel.adresse && nichtGezaehlt()) {
    return (
      <li className="flex">
        <a href={spiel.adresse} className="kachel kachel-link flex w-full items-center gap-3 px-4 py-3 text-sbb-metal dark:text-sbb-storm">
          <Prellbock />
          <span className="min-w-0 flex-1 truncate font-medium">{spiel.titel}</span>
          <span className="shrink-0 rounded-lg border border-current px-2 py-0.5 text-xs font-medium">Im Bau · öffnen</span>
        </a>
      </li>
    )
  }
  return (
    <li className="kachel flex items-center gap-3 px-4 py-3 text-sbb-metal dark:text-sbb-storm"
        aria-label={`${spiel.titel}, im Bau`}>
      <Prellbock />
      <span className="min-w-0 flex-1 truncate font-medium">{spiel.titel}</span>
      <span className="shrink-0 rounded-lg border border-current px-2 py-0.5 text-xs font-medium">Im Bau</span>
    </li>
  )
}

/** Ein Gleisstück, das an einem Prellbock endet: hier geht es noch nicht weiter */
function Prellbock() {
  return (
    <svg viewBox="0 0 120 24" className="h-5 w-16 shrink-0" aria-hidden="true" fill="none" stroke="currentColor"
         strokeWidth="1.6" strokeLinecap="round">
      <path d="M2 9h92M2 17h92" />
      {[8, 22, 36, 50, 64, 78].map((x) => <path key={x} d={`M${x} 5v16`} strokeWidth="2.4" />)}
      <path d="M96 4v18M96 8l10 5-10 5" />
    </svg>
  )
}

/**
 * Das Zeichen der Marke allein, ohne Quadrat: vier Ringe und drei Linien zum Knoten, nach Michaels Symbol (entwuerfe/logo/svg/taktland-symbol.svg,
 * 2026-12-09); die Ringe sind offen, die Linien enden an ihnen, grund bleibt für ältere Aufrufe
 */
export function Zeichen({ farbe = '#fff', klasse }: { grund?: string; farbe?: string; klasse?: string }) {
  return (
    <svg viewBox="12.9 19.6 78.4 60.3" className={klasse} aria-hidden="true">
      <g fill="none" stroke={farbe} strokeWidth={4.18} strokeMiterlimit={10}>
        <circle cx={43.39} cy={28.25} r={6.47} /><circle cx={21.55} cy={49.72} r={6.47} /><circle cx={82.6} cy={49.72} r={6.47} /><circle cx={35.61} cy={71.2} r={6.47} />
        <path d="M28.02 49.72H76.13" />
        <path d="M49.99,28.15s9.36-.61,16.04,7.41c5.88,7.06,11.69,9.2,11.69,9.2" />
        <path d="M77.99,54.59s-7.33,4.79-12.73,9.57c-7.63,6.75-14.56,7.89-23.31,7.59" />
      </g>
    </svg>
  )
}
